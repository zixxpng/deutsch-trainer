import { PKCE_STORAGE_KEY } from "@dt/ai";
import {
  type PersistResult,
  type StorageEstimate,
  backupFileName,
  canShareFiles,
  formatBytes,
  isBackupError,
  isZipBlob,
  saveBackup,
  shareBackup,
} from "@dt/platform";
import { Button, Dialog, ListPage, Section, SegmentedControl, TextArea, TextField, Toggle, showToast } from "@dt/ui";
import { FileUp, HardDrive, Trash2 } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { comfortStore } from "../../app/ComfortSettings.js";
import { resetAvatar } from "../../app/avatar.js";
import { usePlatform } from "../../platform/PlatformProvider.js";
import type { WebPlatform } from "../../platform/platform.js";
import { notifySettingsChanged } from "../../platform/settings.js";
import { formatDate } from "./format.js";
import { importLegacyText } from "./legacy.js";
import { PageLoading, StatusMessage, type Tone } from "./parts.js";
import { T } from "./texts.js";

const D = T.data;

interface Message {
  tone: Tone;
  title: string;
  lines?: string[];
}

function Panel({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-4 rounded-lg bg-surface shadow-card p-4 md:p-5">{children}</div>;
}

function Feedback({ message }: { message: Message | null }) {
  // The live region exists before the message, so screen readers hear it.
  return (
    <div aria-live="polite" className="empty:hidden">
      {message && (
        <StatusMessage tone={message.tone} title={message.title}>
          {message.lines?.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </StatusMessage>
      )}
    </div>
  );
}

export function DataPage() {
  const p = usePlatform();
  // Bumped after restore, legacy import and delete, so every section reads the device again.
  const [epoch, setEpoch] = useState(0);
  const changed = useCallback(() => setEpoch((e) => e + 1), []);
  return (
    <ListPage title={D.title} lead={D.lead} back={{ href: "/profil", label: D.back }}>
      {p.status === "error" ? (
        <StatusMessage tone="bad" title={T.storageError}>
          {p.error.message}
        </StatusMessage>
      ) : p.status !== "ready" ? (
        <PageLoading />
      ) : (
        <>
          <StorageSection platform={p.platform} epoch={epoch} />
          <CreateSection platform={p.platform} epoch={epoch} onCreated={changed} />
          <RestoreSection platform={p.platform} onRestored={changed} />
          <LegacySection platform={p.platform} onImported={changed} />
          <DeleteSection platform={p.platform} onDeleted={changed} />
        </>
      )}
    </ListPage>
  );
}

function StorageSection({ platform, epoch }: { platform: WebPlatform; epoch: number }) {
  const [estimate, setEstimate] = useState<StorageEstimate | null | undefined>(undefined);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [result, setResult] = useState<PersistResult | null>(null);
  const [busy, setBusy] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: epoch re-reads after data changes
  useEffect(() => {
    void platform.storage.estimate().then(setEstimate);
    void platform.storage.isPersisted().then(setPersisted);
  }, [platform, epoch]);

  const ask = async () => {
    setBusy(true);
    const r = await platform.storage.requestPersist();
    setResult(r);
    setPersisted(r === "granted" ? true : persisted);
    setBusy(false);
  };

  const message: Message | null =
    persisted === true
      ? { tone: "ok", title: D.persistGranted }
      : result === "denied"
        ? { tone: "info", title: D.persistDenied }
        : result === "unsupported"
          ? { tone: "info", title: D.persistUnsupported }
          : null;

  return (
    <Section title={D.storage}>
      <Panel>
        <p className="flex items-center gap-2">
          <HardDrive aria-hidden="true" className="size-5 shrink-0 text-ink-2" />
          {estimate === undefined
            ? T.loading
            : estimate === null || estimate.quota === 0
              ? D.storageUnknown
              : D.storageUsed(formatBytes(estimate.usage), formatBytes(estimate.quota))}
        </p>
        {persisted !== true && <p className="text-ink-2 text-sm">{D.persistExplain}</p>}
        <Feedback message={message} />
        {persisted !== true && result === null && (
          <Button variant="secondary" className="self-start" isPending={busy} onPress={() => void ask()}>
            {D.persistAction}
          </Button>
        )}
      </Panel>
    </Section>
  );
}

function CreateSection({
  platform,
  epoch,
  onCreated,
}: { platform: WebPlatform; epoch: number; onCreated: () => void }) {
  const [withMedia, setWithMedia] = useState(false);
  const [withKeys, setWithKeys] = useState(false);
  const [busy, setBusy] = useState<"download" | "share" | null>(null);
  const [last, setLast] = useState<number | null | undefined>(undefined);
  const [message, setMessage] = useState<Message | null>(null);
  const canShare =
    typeof File !== "undefined" && canShareFiles(new File(["{}"], "probe.json", { type: "application/json" }));

  // biome-ignore lint/correctness/useExhaustiveDependencies: epoch re-reads after data changes
  useEffect(() => {
    void platform.backup.lastBackupAt().then(setLast);
  }, [platform, epoch]);

  const create = async (how: "download" | "share") => {
    setBusy(how);
    setMessage(null);
    try {
      const blob = await platform.backup.create({ includeKeys: withKeys, includeMedia: withMedia });
      const name = backupFileName(new Date(), isZipBlob(blob));
      let shared = false;
      if (how === "share") {
        const r = await shareBackup(blob, name);
        if (r === "cancelled") return;
        shared = r === "shared";
      }
      if (!shared) await saveBackup(platform.bridge, blob, name);
      const dropped = platform.backup.lastCreate?.dropped ?? 0;
      setMessage({
        tone: "ok",
        title: shared ? D.shared : D.created,
        lines: [D.createdHint(name), ...(dropped > 0 ? [D.dropped(dropped)] : [])],
      });
      onCreated();
    } catch {
      setMessage({ tone: "bad", title: D.createFailed });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Section title={D.create} description={D.createLead}>
      <Panel>
        <p className="text-ink-2 text-sm">
          {last === undefined ? T.loading : last === null ? D.noBackup : D.lastBackup(formatDate(last))}
        </p>
        <div className="flex flex-col gap-1">
          <Toggle isSelected={withMedia} onChange={setWithMedia} description={D.withMediaHint}>
            {D.withMedia}
          </Toggle>
          <Toggle isSelected={withKeys} onChange={setWithKeys} description={D.withKeysHint}>
            {D.withKeys}
          </Toggle>
        </div>
        <Feedback message={message} />
        <div className="flex flex-wrap gap-2">
          <Button isPending={busy === "download"} isDisabled={busy !== null} onPress={() => void create("download")}>
            {D.download}
          </Button>
          {canShare && (
            <Button
              variant="secondary"
              isPending={busy === "share"}
              isDisabled={busy !== null}
              onPress={() => void create("share")}
            >
              {D.share}
            </Button>
          )}
        </div>
      </Panel>
    </Section>
  );
}

/** A hidden file input opened by a button: keyboard, screen readers and phones get the system picker. */
function FilePicker({
  label,
  accept,
  onFile,
  testId,
}: {
  label: string;
  accept: string;
  onFile: (file: File) => void;
  testId: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        tabIndex={-1}
        aria-hidden="true"
        data-testid={testId}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
      <Button variant="secondary" className="self-start" onPress={() => input.current?.click()}>
        <FileUp aria-hidden="true" />
        {label}
      </Button>
    </>
  );
}

function RestoreSection({ platform, onRestored }: { platform: WebPlatform; onRestored: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  const restore = async () => {
    if (!file) return;
    setBusy(true);
    setMessage(null);
    try {
      const r = await platform.backup.restore(file, mode);
      const lines = [D.restoredSummary(r.events, r.cards)];
      if (r.keys > 0) lines.push(D.restoredKeys(r.keys));
      if (r.mediaMissing > 0) lines.push(D.mediaMissing(r.mediaMissing));
      setMessage({ tone: "ok", title: D.restored, lines });
      setFile(null);
      notifySettingsChanged(null);
      void comfortStore.load();
      onRestored();
    } catch (e) {
      setMessage({ tone: "bad", title: D.restoreFailed, lines: [isBackupError(e) ? e.message : D.restoreFailed] });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title={D.restore} description={D.restoreLead}>
      <Panel>
        <FilePicker
          label={D.chooseFile}
          accept=".json,.zip,application/json,application/zip"
          testId="backup-file"
          onFile={(f) => {
            setFile(f);
            setMessage(null);
          }}
        />
        {file && (
          <>
            <p className="break-all font-medium">{D.chosen(file.name)}</p>
            <div className="flex flex-col gap-2">
              <h3 className="type-subheading">{D.mode}</h3>
              <SegmentedControl<"merge" | "replace">
                aria-label={D.mode}
                options={[
                  { id: "merge", label: D.merge },
                  { id: "replace", label: D.replace },
                ]}
                value={mode}
                onChange={setMode}
              />
              <p className="text-ink-2 text-sm">{mode === "merge" ? D.mergeHint : D.replaceHint}</p>
            </div>
            <Button
              className="self-start"
              isPending={busy}
              onPress={() => (mode === "replace" ? setConfirm(true) : void restore())}
            >
              {D.restoreAction}
            </Button>
          </>
        )}
        <Feedback message={message} />
      </Panel>
      <Dialog
        isOpen={confirm}
        onOpenChange={setConfirm}
        title={D.replaceConfirmTitle}
        description={D.replaceConfirm}
        actions={({ close }) => (
          <>
            <Button variant="secondary" onPress={close}>
              {D.cancel}
            </Button>
            <Button
              variant="danger"
              onPress={() => {
                close();
                void restore();
              }}
            >
              {D.replaceConfirmAction}
            </Button>
          </>
        )}
      />
    </Section>
  );
}

function LegacySection({ platform, onImported }: { platform: WebPlatform; onImported: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  const run = async () => {
    if (!text.trim()) {
      setMessage({ tone: "bad", title: D.legacyEmpty });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const r = await importLegacyText(platform, text, { content: D.legacyContent, failed: D.legacyFailed });
      if (r.status === "done") {
        setMessage({ tone: "ok", title: D.legacyDone, lines: [D.legacySummary(r.events, r.topics)] });
        setText("");
        onImported();
      } else if (r.status === "again") {
        setMessage({ tone: "info", title: D.legacyAgain });
      } else {
        setMessage({ tone: "bad", title: D.legacyFailed, lines: [r.message] });
      }
    } catch {
      setMessage({ tone: "bad", title: D.legacyFailed });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title={D.legacy} description={D.legacyLead}>
      <Panel>
        <TextArea label={D.legacyField} value={text} onChange={setText} rows={4} showWordCount={false} />
        <div className="flex flex-wrap gap-2">
          <FilePicker
            label={D.legacyFile}
            accept=".txt,.json,text/plain,application/json"
            testId="legacy-file"
            onFile={(f) => {
              setMessage(null);
              void f.text().then(setText);
            }}
          />
          <Button isPending={busy} onPress={() => void run()}>
            {D.legacyAction}
          </Button>
        </div>
        <Feedback message={message} />
      </Panel>
    </Section>
  );
}

function DeleteSection({ platform, onDeleted }: { platform: WebPlatform; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const confirmed = typed.trim().toLowerCase() === D.deleteWord;

  const remove = async () => {
    setBusy(true);
    try {
      await platform.deleteAllData();
      await comfortStore.reset();
      resetAvatar();
      try {
        sessionStorage.removeItem(PKCE_STORAGE_KEY);
      } catch {
        // storage blocked: nothing to remove
      }
      notifySettingsChanged(null);
      setOpen(false);
      setTyped("");
      setMessage(null);
      showToast({ title: D.deleted, tone: "ok" });
      onDeleted();
    } catch {
      setMessage({ tone: "bad", title: D.deleteFailed });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title={D.deleteAll} description={D.deleteLead}>
      <Panel>
        <Button variant="danger" className="self-start" onPress={() => setOpen(true)}>
          <Trash2 aria-hidden="true" />
          {D.deleteAction}
        </Button>
        <Feedback message={message} />
      </Panel>
      <Dialog
        isOpen={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setTyped("");
        }}
        title={D.deleteConfirmTitle}
        description={D.deleteConfirm}
        actions={({ close }) => (
          <>
            <Button variant="secondary" onPress={close}>
              {D.cancel}
            </Button>
            <Button variant="danger" isDisabled={!confirmed} isPending={busy} onPress={() => void remove()}>
              {D.deleteConfirmAction}
            </Button>
          </>
        )}
      >
        <TextField label={D.deleteType} value={typed} onChange={setTyped} autoComplete="off" />
      </Dialog>
    </Section>
  );
}
