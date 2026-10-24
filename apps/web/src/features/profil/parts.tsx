// Small building blocks of the Profil screens, styled only with the design tokens.

import { Loading, SkeletonText, cx } from "@dt/ui";
import { CircleAlert, CircleCheck, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Label, Radio, RadioGroup } from "react-aria-components";

export interface OptionCard<K extends string> {
  id: K;
  title: string;
  description: string;
  /** A short tag after the title ("Aktiv"). */
  tag?: string | undefined;
  isDisabled?: boolean;
}

/**
 * One choice out of a few (a radio group: arrows move, one is chosen), as compact rows on one panel: the title of
 * every option, the description only for the chosen one (screen readers hear every description), and the tag
 * ("Gerade aktiv") written out next to its title.
 */
export function OptionCards<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly OptionCard<K>[];
  value: K | null;
  onChange: (value: K) => void;
}) {
  return (
    <RadioGroup
      value={value}
      onChange={(v) => onChange(v as K)}
      className="flex flex-col gap-0.5 rounded-lg bg-surface shadow-card p-1.5"
      aria-label={label}
    >
      <Label className="sr-only">{label}</Label>
      {options.map((o) => (
        <Radio
          key={o.id}
          value={o.id}
          {...(o.isDisabled ? { isDisabled: true } : {})}
          className={({ isSelected, isFocusVisible, isHovered }) =>
            cx(
              "flex min-h-touch cursor-pointer items-start gap-3 rounded-md px-3.5 py-3 transition-colors duration-fast",
              isSelected ? "bg-brand-soft" : isHovered ? "bg-surface-2" : "bg-surface",
              isFocusVisible && "outline-2 outline-focus outline-offset-2",
              "data-disabled:cursor-default data-disabled:opacity-40",
            )
          }
        >
          {({ isSelected }) => (
            <>
              <span
                aria-hidden="true"
                className={cx(
                  "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2",
                  isSelected ? "border-brand bg-brand" : "border-line-strong bg-surface",
                )}
              >
                {isSelected && <span className="size-2 rounded-full bg-on-brand" />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-2 font-semibold leading-snug">
                  {o.title}
                  {o.tag && <span className="rounded-full bg-hl px-2 font-semibold text-hl-ink text-xs">{o.tag}</span>}
                </span>
                <span className={isSelected ? "text-ink-2 text-sm" : "sr-only"}>{o.description}</span>
              </span>
            </>
          )}
        </Radio>
      ))}
    </RadioGroup>
  );
}

export type Tone = "ok" | "bad" | "info";

/**
 * A message after an action. `bad` is announced at once (role="alert"), the others politely; the icon and the words
 * carry the meaning, the colour only supports it.
 */
export function StatusMessage({ tone, title, children }: { tone: Tone; title?: string; children?: ReactNode }) {
  const Icon = tone === "ok" ? CircleCheck : tone === "bad" ? CircleAlert : Info;
  return (
    <div
      role={tone === "bad" ? "alert" : "status"}
      className={cx(
        "flex items-start gap-3 rounded-md p-3",
        tone === "ok" ? "bg-ok-soft" : tone === "bad" ? "bg-bad-soft" : "bg-surface-2",
      )}
    >
      <Icon
        aria-hidden="true"
        className={cx("mt-0.5 size-5 shrink-0", tone === "ok" ? "text-ok" : tone === "bad" ? "text-bad" : "text-ink-2")}
      />
      <div className="flex min-w-0 flex-col gap-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-sm">{children}</div>}
      </div>
    </div>
  );
}

/** Numbered steps of a setup. */
export function Steps({ steps }: { steps: readonly ReactNode[] }) {
  return (
    <ol className="flex flex-col gap-2">
      {steps.map((s, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static list, order never changes
        <li key={i} className="flex gap-3">
          <span
            aria-hidden="true"
            className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 font-semibold text-sm"
          >
            {i + 1}
          </span>
          <span className="min-w-0">{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** A label above a native select (accessible everywhere, the phone's own picker on touch devices). */
export function SelectField({
  label,
  value,
  onChange,
  options,
  id,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { id: string; label: string }[];
  id: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold text-sm">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-12 w-full min-w-0 rounded-md border-2 border-line-strong bg-surface px-3 text-base text-ink focus:border-focus"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/** A short code line the learner can copy (the Ollama start command). */
export function CodeLine({ children }: { children: string }) {
  return (
    <code className="block overflow-x-auto whitespace-pre rounded-md bg-surface-2 px-3 py-2 text-sm">{children}</code>
  );
}

/** Skeleton while the device storage opens. */
export function PageLoading() {
  return <Loading isLoading skeleton={<SkeletonText lines={4} />} />;
}
