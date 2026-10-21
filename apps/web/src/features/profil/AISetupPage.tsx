import {
  type AISettings,
  AISettingsSchema,
  AI_SETTINGS_KEY,
  DEFAULT_AI_SETTINGS,
  type PresetId,
  type ProviderPreset,
  activeProvider,
  beginOpenRouterConnect,
  completeOpenRouterConnect,
  configFromPreset,
  detectChromeTranslator,
  httpFromBridge,
  isAIError,
  nextCustomId,
  presetOf,
  readAuthCode,
  removeProvider,
  setActiveProvider,
  stripAuthCode,
  upsertProvider,
} from "@dt/ai";
import type { AIProviderConfig } from "@dt/core";
import { Button, Card, Link, ListPage, Section, SegmentedControl, TextField, Toggle } from "@dt/ui";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { type SettingHandle, usePlatform, useSetting } from "../../platform/PlatformProvider.js";
import type { WebPlatform } from "../../platform/platform.js";
import { buildTarget } from "../../target.js";
import {
  type AIChoice,
  type ModelOption,
  canRedirect,
  choiceOf,
  isKeyMissing,
  keyPresets,
  localPresets,
  modelOptions,
  ollamaCommand,
  providerName,
  testConnection,
} from "./ai-setup.js";
import { CodeLine, OptionCards, PageLoading, SelectField, StatusMessage, Steps, type Tone } from "./parts.js";
import { AI, PROVIDER_TEXT, T } from "./texts.js";

interface Message {
  tone: Tone;
  title: string;
  detail?: string | undefined;
}

const errorText = (e: unknown, fallback: string) => (isAIError(e) ? e.message : fallback);

/** OpenRouter's one-time codes already exchanged in this tab (StrictMode runs effects twice). */
const handledCodes = new Set<string>();

export function AISetupPage() {
  const p = usePlatform();
  return (
    <ListPage title={AI.title} lead={AI.lead} back={{ href: "/profil", label: AI.back }}>
      {p.status === "error" ? (
        <StatusMessage tone="bad" title={T.storageError}>
          {p.error.message}
        </StatusMessage>
      ) : p.status !== "ready" ? (
        <PageLoading />
      ) : (
        <AISetup platform={p.platform} />
      )}
    </ListPage>
  );
}

function AISetup({ platform }: { platform: WebPlatform }) {
  const settings = useSetting(AI_SETTINGS_KEY, AISettingsSchema, DEFAULT_AI_SETTINGS);
  const active = activeProvider(settings.value);
  const [choice, setChoice] = useState<AIChoice | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [keyMissing, setKeyMissing] = useState(false);
  const [connecting, setConnecting] = useState(false);

  // The choice starts at what is stored, once it has been read.
  useEffect(() => {
    if (settings.loaded && choice === null) setChoice(choiceOf(activeProvider(settings.value)));
  }, [settings.loaded, settings.value, choice]);

  useEffect(() => {
    void isKeyMissing(settings.value, platform.keys).then(setKeyMissing);
  }, [settings.value, platform]);

  // Back from OpenRouter with ?code=…: exchange it for the learner's key (OAuth PKCE).
  useEffect(() => {
    if (!settings.loaded) return;
    const href = window.location.href;
    const code = readAuthCode(href);
    if (!code || handledCodes.has(code)) return;
    handledCodes.add(code);
    setChoice("openrouter");
    setConnecting(true);
    void (async () => {
      try {
        const r = await completeOpenRouterConnect({
          href,
          storage: window.sessionStorage,
          http: httpFromBridge(platform.bridge),
          saveKey: (ref, key) => platform.keys.set(ref, key),
        });
        if (r.status === "connected") {
          await settings.set(upsertProvider(settings.value, configFromPreset("openrouter")));
          setMessage({ tone: "ok", title: AI.openrouter.connected, detail: AI.saved("OpenRouter") });
        }
      } catch (e) {
        setMessage({ tone: "bad", title: errorText(e, AI.openrouter.connected) });
      } finally {
        window.history.replaceState(window.history.state, "", stripAuthCode(href));
        setConnecting(false);
      }
    })();
  }, [settings, platform]);

  const save = async (next: AISettings, title: string) => {
    await settings.set(next);
    setMessage({ tone: "ok", title });
  };

  const remove = async (config: AIProviderConfig) => {
    if (config.keyRef) await platform.keys.remove(config.keyRef);
    await save(removeProvider(settings.value, config.id), AI.removed);
    setChoice("none");
  };

  if (!settings.loaded || choice === null) return <PageLoading />;

  const options = (["none", "local", "openrouter", "key"] as const).map((id) => ({
    id,
    title: AI.options[id].title,
    description: AI.options[id].description,
    tag: choiceOf(active) === id ? AI.current : undefined,
  }));

  return (
    <>
      {active && (
        <ActiveCard platform={platform} config={active} keyMissing={keyMissing} onRemove={() => void remove(active)} />
      )}
      <div aria-live="polite" className="empty:hidden">
        {message && (
          <StatusMessage tone={message.tone} title={message.title}>
            {message.detail}
          </StatusMessage>
        )}
      </div>

      <Section title={AI.choose}>
        <OptionCards
          label={AI.choose}
          options={options}
          value={choice}
          onChange={(c) => {
            setChoice(c);
            setMessage(null);
          }}
        />
        {choice === "none" && (
          <Card>
            <p>{AI.noneText}</p>
            {active ? (
              <Button
                className="self-start"
                onPress={() => void save(setActiveProvider(settings.value, null), AI.noneDone)}
              >
                {AI.noneAction}
              </Button>
            ) : null}
          </Card>
        )}
        {choice === "local" && <LocalPanel platform={platform} settings={settings} onSaved={setMessage} />}
        {choice === "openrouter" && (
          <OpenRouterPanel platform={platform} settings={settings} connecting={connecting} onSaved={setMessage} />
        )}
        {choice === "key" && <KeyPanel platform={platform} settings={settings} onSaved={setMessage} />}
      </Section>

      <TranslatorToggle settings={settings} />

      <section aria-labelledby="ai-privacy" className="flex flex-col gap-2 px-1">
        <h2 id="ai-privacy" className="type-label">
          {AI.privacyTitle}
        </h2>
        <p className="max-w-reader text-ink-2 text-sm">{AI.privacy}</p>
        <p className="max-w-reader text-ink-2 text-sm">{AI.keyNote}</p>
      </section>
    </>
  );
}

function ActiveCard({
  platform,
  config,
  keyMissing,
  onRemove,
}: {
  platform: WebPlatform;
  config: AIProviderConfig;
  keyMissing: boolean;
  onRemove: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Message | null>(null);
  const name = providerName(config);
  const local = presetOf(config).local;

  const test = async () => {
    setBusy(true);
    setResult(null);
    try {
      const models = await testConnection(config, null, platform.bridge);
      setResult({ tone: "ok", title: AI.testOk(models.length) });
    } catch (e) {
      setResult({ tone: "bad", title: errorText(e, AI.test) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card as="section" aria-labelledby="ai-active">
      <div className="flex items-start gap-3">
        {keyMissing ? (
          <CircleAlert aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-ink-2" />
        ) : (
          <CircleCheck aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-ok" />
        )}
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="ai-active" className="type-subheading">
            {keyMissing ? T.aiStatus.keyMissing(name) : T.aiStatus.connected(name)}
          </h2>
          {config.model && <p className="break-all text-ink-2 text-sm">{`${AI.pickModel}: ${config.model}`}</p>}
        </div>
      </div>
      {keyMissing && <StatusMessage tone="info" title={AI.missingKeyHere} />}
      <div aria-live="polite" className="empty:hidden">
        {result && <StatusMessage tone={result.tone} title={result.title} />}
      </div>
      <div className="flex flex-wrap gap-2 pl-9">
        {!keyMissing && (
          <Button variant="secondary" isPending={busy} onPress={() => void test()}>
            {AI.test}
          </Button>
        )}
        <Button variant="danger" onPress={onRemove}>
          {local || !config.keyRef ? AI.removeLocal : AI.remove}
        </Button>
      </div>
    </Card>
  );
}

function LimitsNote({ presetId }: { presetId: PresetId }) {
  const text = PROVIDER_TEXT[presetId];
  return (
    <div className="flex flex-col gap-1 rounded-md bg-surface-2 p-3 text-sm">
      <p className="font-semibold">{AI.limitsTitle}</p>
      <p>{text.limits}</p>
      <p className="text-ink-2">{AI.limitsNote}</p>
      <p>{text.privacy}</p>
    </div>
  );
}

interface PanelProps {
  platform: WebPlatform;
  settings: SettingHandle<AISettings>;
  onSaved: (m: Message) => void;
}

/** Test, pick a model, save: shared by every way of connecting. */
function useConnect(platform: WebPlatform) {
  const [busy, setBusy] = useState<"test" | "save" | null>(null);
  const [models, setModels] = useState<ModelOption[] | null>(null);
  const [model, setModel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [okText, setOkText] = useState<string | null>(null);

  const test = async (preset: ProviderPreset, config: AIProviderConfig, key: string | null) => {
    setBusy("test");
    setError(null);
    setOkText(null);
    try {
      const list = modelOptions(preset.id, await testConnection(config, key, platform.bridge), preset.defaultModel);
      setModels(list);
      const first = list[0]?.id ?? config.model ?? "";
      setModel((m) => (m && list.some((o) => o.id === m) ? m : first));
      setOkText(preset.local && list.length === 0 ? AI.noModels : AI.testOk(list.length));
      return list;
    } catch (e) {
      setModels(null);
      setError(errorText(e, AI.test));
      return null;
    } finally {
      setBusy(null);
    }
  };

  const reset = () => {
    setModels(null);
    setModel("");
    setError(null);
    setOkText(null);
  };

  return { busy, setBusy, models, model, setModel, error, setError, okText, test, reset };
}

function ConnectFeedback({ error, okText }: { error: string | null; okText: string | null }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {error ? <StatusMessage tone="bad" title={error} /> : okText ? <StatusMessage tone="ok" title={okText} /> : null}
    </div>
  );
}

function ModelPicker({
  models,
  model,
  onChange,
}: { models: ModelOption[]; model: string; onChange: (m: string) => void }) {
  const id = useId();
  if (models.length === 0) return null;
  return (
    <SelectField
      id={id}
      label={AI.pickModel}
      value={model}
      onChange={onChange}
      options={models.map((m) => ({ id: m.id, label: m.recommended ? `${m.label} (${AI.recommended})` : m.label }))}
    />
  );
}

function LocalPanel({ platform, settings, onSaved }: PanelProps) {
  const presets = localPresets(buildTarget);
  const [presetId, setPresetId] = useState<PresetId>(presets[0]?.id ?? "ollama");
  const preset = presets.find((p) => p.id === presetId);
  const [baseUrl, setBaseUrl] = useState(preset?.baseUrl ?? "");
  const c = useConnect(platform);

  if (!preset) return <StatusMessage tone="info" title={AI.local.notHere} />;
  const config = configFromPreset(preset.id, {
    baseUrl: baseUrl.trim() || preset.baseUrl,
    ...(c.model ? { model: c.model } : {}),
  });
  const steps = AI.local.steps(PROVIDER_TEXT[preset.id].name);

  return (
    <Card>
      {presets.length > 1 && (
        <div className="flex flex-col gap-2">
          <h2 className="type-subheading">{AI.local.program}</h2>
          <SegmentedControl<PresetId>
            aria-label={AI.local.program}
            options={presets.map((p) => ({ id: p.id, label: PROVIDER_TEXT[p.id].name }))}
            value={presetId}
            onChange={(id) => {
              setPresetId(id);
              const next = presets.find((p) => p.id === id);
              setBaseUrl(next?.baseUrl ?? "");
              c.reset();
            }}
          />
        </div>
      )}
      <Steps steps={steps} />
      {preset.id === "ollama" && <CodeLine>{ollamaCommand(window.location.origin)}</CodeLine>}
      <TextField label={AI.local.address} value={baseUrl} onChange={setBaseUrl} inputMode="url" autoComplete="off" />
      <ConnectFeedback error={c.error} okText={c.okText} />
      {c.models && <ModelPicker models={c.models} model={c.model} onChange={c.setModel} />}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" isPending={c.busy === "test"} onPress={() => void c.test(preset, config, null)}>
          {AI.test}
        </Button>
        {c.models && c.models.length > 0 && (
          <Button
            isPending={c.busy === "save"}
            onPress={() =>
              void (async () => {
                await settings.set(upsertProvider(settings.value, config));
                onSaved({ tone: "ok", title: AI.saved(PROVIDER_TEXT[preset.id].name) });
              })()
            }
          >
            {AI.save}
          </Button>
        )}
      </div>
      <LimitsNote presetId={preset.id} />
    </Card>
  );
}

function OpenRouterPanel({ platform, settings, onSaved, connecting }: PanelProps & { connecting: boolean }) {
  const oneClick = canRedirect(buildTarget, window.location.protocol);
  const [manual, setManual] = useState(!oneClick);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = async () => {
    setStarting(true);
    setError(null);
    try {
      const callbackUrl = stripAuthCode(window.location.href);
      const url = await beginOpenRouterConnect({ callbackUrl, storage: window.sessionStorage });
      window.location.assign(url);
    } catch (e) {
      setError(errorText(e, AI.openrouter.connect));
      setStarting(false);
    }
  };

  return (
    <Card>
      {oneClick ? (
        <Steps steps={AI.openrouter.steps} />
      ) : (
        <StatusMessage tone="info" title={AI.openrouter.noRedirect} />
      )}
      {oneClick && (
        <Button
          size="lg"
          fullWidth
          isPending={starting || connecting}
          onPress={() => void connect()}
          className="sm:w-auto sm:self-start"
        >
          {connecting ? AI.openrouter.connecting : AI.openrouter.connect}
        </Button>
      )}
      {error && <StatusMessage tone="bad" title={error} />}
      {oneClick && !manual && (
        <Button variant="ghost" className="self-start" onPress={() => setManual(true)}>
          {AI.openrouter.manual}
        </Button>
      )}
      {manual && (
        <KeyForm
          platform={platform}
          settings={settings}
          onSaved={onSaved}
          preset={presetOf({ id: "openrouter" })}
          showLimits={false}
        />
      )}
      <LimitsNote presetId="openrouter" />
    </Card>
  );
}

function KeyPanel({ platform, settings, onSaved }: PanelProps) {
  const presets = keyPresets(buildTarget);
  const [presetId, setPresetId] = useState<PresetId>(presets[0]?.id ?? "gemini");
  const preset = presets.find((p) => p.id === presetId) ?? presets[0];
  const id = useId();
  if (!preset) return null;
  return (
    <Card>
      <SelectField
        id={id}
        label={AI.key.provider}
        value={preset.id}
        onChange={(v) => setPresetId(v as PresetId)}
        options={presets.map((p) => ({
          id: p.id,
          label: p.isDefault ? `${PROVIDER_TEXT[p.id].name} (${AI.recommended})` : PROVIDER_TEXT[p.id].name,
        }))}
      />
      <p className="text-ink-2 text-sm">{PROVIDER_TEXT[preset.id].short}</p>
      {buildTarget === "web" || buildTarget === "single-file" ? (
        <p className="text-ink-2 text-sm">{AI.key.appOnly}</p>
      ) : null}
      <KeyForm key={preset.id} platform={platform} settings={settings} onSaved={onSaved} preset={preset} showLimits />
    </Card>
  );
}

function KeyForm({
  platform,
  settings,
  onSaved,
  preset,
  showLimits,
}: PanelProps & { preset: ProviderPreset; showLimits: boolean }) {
  const isCustom = preset.id === "custom";
  const [key, setKey] = useState("");
  const [baseUrl, setBaseUrl] = useState(preset.baseUrl);
  const [customModel, setCustomModel] = useState("");
  const c = useConnect(platform);
  const text = PROVIDER_TEXT[preset.id];

  const configFor = (model: string): AIProviderConfig => {
    const id = isCustom ? nextCustomId(settings.value) : preset.id;
    const over: Parameters<typeof configFromPreset>[1] = { id };
    if (isCustom) over.baseUrl = baseUrl.trim().replace(/\/+$/, "");
    if (model) over.model = model;
    return configFromPreset(preset.id, over);
  };

  const validate = (): string | null => {
    if (preset.needsKey && !key.trim()) return AI.key.missing;
    if (isCustom && !/^https?:\/\/\S+$/.test(baseUrl.trim())) return AI.key.missingUrl;
    return null;
  };

  const test = async () => {
    const problem = validate();
    if (problem) {
      c.setError(problem);
      return null;
    }
    return c.test(preset, configFor(isCustom ? customModel.trim() : c.model), key.trim() || null);
  };

  const save = async () => {
    // Saving tests first, so a wrong key is never stored as working.
    const list = c.models ?? (await test());
    if (!list) return;
    c.setBusy("save");
    try {
      const model = isCustom ? customModel.trim() || c.model : c.model || preset.defaultModel || "";
      const config = configFor(model);
      if (config.keyRef && key.trim()) await platform.keys.set(config.keyRef, key.trim());
      await settings.set(upsertProvider(settings.value, config));
      setKey("");
      c.reset();
      onSaved({ tone: "ok", title: AI.saved(text.name) });
    } finally {
      c.setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {text.steps && <Steps steps={text.steps} />}
      {preset.keyUrl && (
        <Link href={preset.keyUrl} isExternal className="self-start">
          {AI.key.createKey(text.name)}
        </Link>
      )}
      {isCustom && (
        <>
          <TextField label={AI.key.baseUrl} value={baseUrl} onChange={setBaseUrl} inputMode="url" autoComplete="off" />
          <TextField
            label={AI.key.model}
            description={AI.key.modelHint}
            value={customModel}
            onChange={setCustomModel}
            autoComplete="off"
          />
        </>
      )}
      <TextField
        label={AI.key.field}
        description={AI.key.fieldHint}
        type="password"
        value={key}
        onChange={(v) => {
          setKey(v);
          c.reset();
        }}
        autoComplete="off"
        spellCheck="false"
      />
      <ConnectFeedback error={c.error} okText={c.okText} />
      {c.models && !isCustom && <ModelPicker models={c.models} model={c.model} onChange={c.setModel} />}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          isPending={c.busy === "test"}
          isDisabled={c.busy !== null}
          onPress={() => void test()}
        >
          {AI.test}
        </Button>
        <Button isPending={c.busy === "save"} isDisabled={c.busy !== null} onPress={() => void save()}>
          {AI.save}
        </Button>
      </div>
      {showLimits && <LimitsNote presetId={preset.id} />}
    </div>
  );
}

function TranslatorToggle({ settings }: { settings: SettingHandle<AISettings> }) {
  const [available] = useState(() => detectChromeTranslator() !== null);
  if (!available) return null;
  return (
    <Card>
      <Toggle
        isSelected={settings.value.chromeTranslator}
        onChange={(on) => void settings.set({ ...settings.value, chromeTranslator: on })}
        description={AI.translatorHint}
      >
        {AI.translator}
      </Toggle>
    </Card>
  );
}
