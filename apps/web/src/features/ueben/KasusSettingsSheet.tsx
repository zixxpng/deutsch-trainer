// Kasus trainer settings (legacy settings sheet in 50-hub.js): contexts, cases, determiner groups, and what the
// exercise shows. At least one entry of each group stays on. Applied when the sheet closes, like legacy.

import type { KasusSettings } from "@dt/content";
import { Button, Chip, ChipGroup, Sheet, Toggle } from "@dt/ui";
import { useEffect, useState } from "react";
import { DEFAULT_KASUS_SETTINGS } from "./data/practice.js";
import type { PracticeSettings } from "./data/practice.js";
import { t } from "./strings.js";

const CONTEXTS: readonly [keyof KasusSettings["ctx"], string][] = [
  ["wohnen", "Wohnen & Alltag"],
  ["uni", "Uni"],
  ["amt", "Ämter & Bank"],
  ["job", "Job & Hotel"],
  ["text", "Meinung & Text"],
];
const CASES: readonly [keyof KasusSettings["cases"], string][] = [
  ["N", "Nominativ"],
  ["A", "Akkusativ"],
  ["D", "Dativ"],
  ["G", "Genitiv"],
];
const DETS: readonly (keyof KasusSettings["dets"])[] = ["der", "ein", "null"];

type Patch = Pick<PracticeSettings, "kasus" | "showCase" | "showGender">;

function Group<K extends string>({
  label,
  entries,
  value,
  onChange,
}: {
  label: string;
  entries: readonly [K, string][];
  value: Record<K, boolean>;
  onChange: (v: Record<K, boolean>) => void;
}) {
  const selected = entries.filter(([k]) => value[k]).map(([k]) => k);
  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold text-sm" id={`kasus-${label}`}>
        {label}
      </p>
      <ChipGroup
        aria-labelledby={`kasus-${label}`}
        selectedKeys={selected}
        disallowEmptySelection
        onSelectionChange={(keys) => {
          const next = Object.fromEntries(entries.map(([k]) => [k, keys.has(k)])) as Record<K, boolean>;
          if (Object.values(next).some(Boolean)) onChange(next);
        }}
      >
        {entries.map(([k, l]) => (
          <Chip key={k} id={k}>
            {l}
          </Chip>
        ))}
      </ChipGroup>
    </div>
  );
}

export function KasusSettingsSheet({
  isOpen,
  onOpenChange,
  settings,
  onApply,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  settings: PracticeSettings;
  onApply: (patch: Partial<Patch>) => void;
}) {
  const [draft, setDraft] = useState<Patch>(settings);
  useEffect(() => {
    if (isOpen) setDraft({ kasus: settings.kasus, showCase: settings.showCase, showGender: settings.showGender });
  }, [isOpen, settings]);

  const close = (open: boolean) => {
    if (!open) {
      const kasusChanged = JSON.stringify(draft.kasus) !== JSON.stringify(settings.kasus);
      const patch: Partial<Patch> = { showCase: draft.showCase, showGender: draft.showGender };
      if (kasusChanged) patch.kasus = draft.kasus;
      if (kasusChanged || draft.showCase !== settings.showCase || draft.showGender !== settings.showGender)
        onApply(patch);
    }
    onOpenChange(open);
  };
  const kasus = draft.kasus ?? DEFAULT_KASUS_SETTINGS;
  const setKasus = (k: Partial<KasusSettings>) => setDraft((d) => ({ ...d, kasus: { ...kasus, ...k } }));

  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={close}
      title={t.settings.title}
      description={t.settings.description}
      actions={({ close: done }) => <Button onPress={done}>{t.settings.done}</Button>}
    >
      <div className="flex flex-col gap-5">
        <Group label={t.settings.contexts} entries={CONTEXTS} value={kasus.ctx} onChange={(ctx) => setKasus({ ctx })} />
        <Group label={t.settings.cases} entries={CASES} value={kasus.cases} onChange={(cases) => setKasus({ cases })} />
        <Group
          label={t.settings.determiners}
          entries={DETS.map((k) => [k, t.settings.dets[k]] as [typeof k, string])}
          value={kasus.dets}
          onChange={(dets) => setKasus({ dets })}
        />
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-sm">{t.settings.options}</p>
          <Toggle isSelected={draft.showCase} onChange={(showCase) => setDraft((d) => ({ ...d, showCase }))}>
            {t.settings.showCase}
          </Toggle>
          <Toggle isSelected={draft.showGender} onChange={(showGender) => setDraft((d) => ({ ...d, showGender }))}>
            {t.settings.showGender}
          </Toggle>
          <Toggle isSelected={kasus.traps} onChange={(traps) => setKasus({ traps })}>
            {t.settings.traps}
          </Toggle>
        </div>
      </div>
    </Sheet>
  );
}
