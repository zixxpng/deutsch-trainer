import { AISettingsSchema, AI_SETTINGS_KEY, DEFAULT_AI_SETTINGS, activeProvider } from "@dt/ai";
import type { HelperLang, Level } from "@dt/core";
import {
  AVATARS,
  Avatar,
  type AvatarName,
  Chip,
  ChipGroup,
  InstallCard,
  List,
  ListItem,
  ListPage,
  Section,
  SegmentedControl,
} from "@dt/ui";
import { Database, FileText, Sparkles } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "react-aria-components";
import { ComfortSettings } from "../../app/ComfortSettings.js";
import { setAvatar, useAvatar } from "../../app/avatar.js";
import { useInstallPrompt } from "../../app/install.js";
import { usePlatform, useSetting } from "../../platform/PlatformProvider.js";
import {
  DAILY_MINUTES,
  DEFAULT_PROFILE,
  GOALS,
  type Goal,
  INTERESTS,
  type LearnerProfile,
  LearnerProfileSchema,
  PROFILE_KEY,
} from "../../platform/profile.js";
import { BackupReminder } from "./BackupReminder.js";
import { providerName } from "./ai-setup.js";
import { formatDate } from "./format.js";
import { PageLoading, StatusMessage } from "./parts.js";
import { GOAL_LABELS, HELPER_OPTIONS, INTEREST_LABELS, LEVEL_OPTIONS, T } from "./texts.js";

export function ProfilPage() {
  const p = usePlatform();
  return (
    <ListPage title={T.profil.title} lead={T.profil.lead} width="wide" emoji={<ProfileAvatar />}>
      {p.status === "error" ? (
        <StatusMessage tone="bad" title={T.storageError}>
          {p.error.message}
        </StatusMessage>
      ) : p.status !== "ready" ? (
        <PageLoading />
      ) : (
        <ProfilBody />
      )}
    </ListPage>
  );
}

function ProfilBody() {
  const profile = useSetting(PROFILE_KEY, LearnerProfileSchema, DEFAULT_PROFILE);
  const install = useInstallPrompt();
  const update = (patch: Partial<LearnerProfile>) => void profile.set({ ...profile.value, ...patch });
  const v = profile.value;

  return (
    <>
      <BackupReminder />

      <Section aside title={T.profil.avatar} description={T.profil.avatarLead}>
        <div className="rounded-lg bg-surface p-4 shadow-card md:p-5">
          <AvatarPicker />
        </div>
      </Section>

      <Section aside title={T.profil.learning} description={T.profil.learningLead}>
        <div className="flex flex-col gap-6 rounded-lg bg-surface shadow-card p-4 md:p-5">
          <Field label={T.profil.level} hint={v.level === null ? T.profil.levelNone : undefined}>
            <SegmentedControl<Level>
              key={v.level ?? "none"}
              aria-label={T.profil.level}
              options={LEVEL_OPTIONS.map((l) => ({ id: l, label: l }))}
              {...(v.level ? { value: v.level } : {})}
              onChange={(level) => update({ level })}
              fullWidth
            />
          </Field>

          <Field label={T.profil.goals}>
            <ChipGroup
              aria-label={T.profil.goals}
              selectedKeys={v.goals}
              onSelectionChange={(keys) => update({ goals: GOALS.filter((g) => keys.has(g)) as Goal[] })}
            >
              {GOALS.map((g) => (
                <Chip key={g} id={g}>
                  {GOAL_LABELS[g]}
                </Chip>
              ))}
            </ChipGroup>
          </Field>

          <Field label={T.profil.minutes}>
            <SegmentedControl<string>
              aria-label={T.profil.minutes}
              options={DAILY_MINUTES.map((m) => ({ id: String(m), label: T.profil.minutesUnit(m) }))}
              value={String(v.dailyMinutes)}
              onChange={(m) => update({ dailyMinutes: Number(m) })}
              fullWidth
            />
          </Field>

          <Field label={T.profil.helper} hint={T.profil.helperHint}>
            <SegmentedControl<string>
              aria-label={T.profil.helper}
              options={HELPER_OPTIONS.map((o) => ({ id: o.id, label: o.label }))}
              value={v.helperLang ?? "none"}
              onChange={(id) => update({ helperLang: id === "none" ? null : (id as HelperLang) })}
            />
          </Field>

          <Field label={T.profil.interests} hint={T.profil.interestsHint}>
            <ChipGroup
              aria-label={T.profil.interests}
              selectedKeys={v.interests}
              onSelectionChange={(keys) => update({ interests: INTERESTS.filter((i) => keys.has(i)) })}
            >
              {INTERESTS.map((i) => (
                <Chip key={i} id={i}>
                  {INTEREST_LABELS[i]}
                </Chip>
              ))}
            </ChipGroup>
          </Field>
        </div>
      </Section>

      <ComfortSettings headingLevel={2} aside />

      <Section aside title={T.profil.more}>
        <List>
          <AIRow />
          <DataRow />
          <ListItem
            href="/profil/lizenzen"
            leading={<FileText className="text-brand" />}
            title={T.profil.licenses}
            subtitle={T.profil.licensesSub}
          />
        </List>
      </Section>

      <InstallCard state={install.state} onInstall={() => void install.install()} />
    </>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string | undefined; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="type-subheading">{label}</h3>
      {hint && <p className="text-ink-2 text-sm">{hint}</p>}
      {children}
    </div>
  );
}

function AIRow() {
  const settings = useSetting(AI_SETTINGS_KEY, AISettingsSchema, DEFAULT_AI_SETTINGS);
  const active = activeProvider(settings.value);
  return (
    <ListItem
      href="/profil/ki"
      leading={<Sparkles className="text-brand" />}
      title={T.profil.ai}
      subtitle={active ? T.aiStatus.connected(providerName(active)) : T.aiStatus.none}
    />
  );
}

function DataRow() {
  const p = usePlatform();
  const [last, setLast] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    if (p.status !== "ready") return;
    void p.platform.backup.lastBackupAt().then(setLast);
  }, [p]);
  return (
    <ListItem
      href="/profil/daten"
      leading={<Database className="text-brand" />}
      title={T.profil.data}
      subtitle={last === undefined ? undefined : last === null ? T.data.noBackup : T.data.lastBackup(formatDate(last))}
    />
  );
}

function ProfileAvatar() {
  return <Avatar name={useAvatar()} size="lg" />;
}

/** Eight animals as round toggle buttons; the chosen one shows in the header, the rail and on Heute. */
function AvatarPicker() {
  const avatar = useAvatar();
  return (
    <ToggleButtonGroup
      aria-label={T.profil.avatar}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[avatar]}
      onSelectionChange={(keys) => {
        const [next] = keys;
        if (typeof next === "string") setAvatar(next as AvatarName);
      }}
      className="flex flex-wrap gap-3"
    >
      {AVATARS.map((a) => (
        <ToggleButton
          key={a}
          id={a}
          aria-label={T.profil.avatarNames[a]}
          className="rounded-full p-1 outline-none ring-2 ring-transparent transition-[box-shadow,transform] duration-fast data-hovered:scale-105 data-selected:ring-brand data-focus-visible:focus-ring"
        >
          <Avatar name={a} size="lg" />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
