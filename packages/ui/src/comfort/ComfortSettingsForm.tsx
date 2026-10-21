import { type ReactNode, useId } from "react";
import { SegmentedControl } from "../components/SegmentedControl.js";
import { Toggle } from "../components/Toggle.js";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";
import { COMFORT_VALUES, type ComfortKey, type ComfortPrefs } from "./comfort.js";

export type ComfortStrings = typeof uiStrings.comfort;

export interface ComfortSettingsFormProps {
  value: ComfortPrefs;
  /** Called with the whole new set on every change; the caller applies and stores it. */
  onChange: (next: ComfortPrefs) => void;
  /** True when the device already asks for reduced motion; shown as a hint under "Bewegung". */
  systemReducesMotion?: boolean;
  strings?: ComfortStrings;
  className?: string;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <span id={id} className="type-label">
        {label}
      </span>
      {children(id)}
      {hint && <p className="text-ink-2 text-sm">{hint}</p>}
    </div>
  );
}

/**
 * The comfort settings as a form: theme, font size, motion, high contrast, wider spacing. Controlled and without
 * storage, so it renders anywhere (the app wraps it as `ComfortSettings` in apps/web/src/app, which applies and
 * persists every change).
 */
export function ComfortSettingsForm({
  value,
  onChange,
  systemReducesMotion = false,
  strings = uiStrings.comfort,
  className,
}: ComfortSettingsFormProps) {
  const set = <K extends ComfortKey>(key: K, next: ComfortPrefs[K]) => {
    if (value[key] !== next) onChange({ ...value, [key]: next });
  };
  return (
    <div className={cx("flex flex-col gap-5", className)}>
      <Field label={strings.theme}>
        {(id) => (
          <SegmentedControl
            aria-labelledby={id}
            fullWidth
            className="max-w-md"
            options={COMFORT_VALUES.theme.map((k) => ({ id: k, label: strings.themeOptions[k] }))}
            value={value.theme}
            onChange={(k) => set("theme", k)}
          />
        )}
      </Field>
      <Field label={strings.fontSize}>
        {(id) => (
          <SegmentedControl
            aria-labelledby={id}
            fullWidth
            className="max-w-md"
            options={COMFORT_VALUES.fontSize.map((k) => ({
              id: k,
              label: strings.fontSizeOptions[k].label,
              "aria-label": strings.fontSizeOptions[k].name,
            }))}
            value={value.fontSize}
            onChange={(k) => set("fontSize", k)}
          />
        )}
      </Field>
      <Field
        label={strings.motion}
        hint={systemReducesMotion && value.motion === "system" ? strings.motionSystemReduces : strings.motionHint}
      >
        {(id) => (
          <SegmentedControl
            aria-labelledby={id}
            fullWidth
            className="max-w-md"
            options={COMFORT_VALUES.motion.map((k) => ({ id: k, label: strings.motionOptions[k] }))}
            value={value.motion}
            onChange={(k) => set("motion", k)}
          />
        )}
      </Field>
      <div className="flex max-w-md flex-col gap-2">
        <Toggle
          description={strings.contrastHint}
          isSelected={value.contrast === "high"}
          onChange={(on) => set("contrast", on ? "high" : "standard")}
        >
          {strings.contrast}
        </Toggle>
        <Toggle
          description={strings.spacingHint}
          isSelected={value.spacing === "wide"}
          onChange={(on) => set("spacing", on ? "wide" : "standard")}
        >
          {strings.spacing}
        </Toggle>
      </div>
    </div>
  );
}
