// Who the learner talks to: a monogram avatar in the Sprechen tint and the register as a written tag ("Sie-Form"),
// so the form of address is never shown by colour or a symbol alone.

import type { Scenario } from "@dt/core";
import { cx } from "@dt/ui";
import { MessageCircle } from "lucide-react";
import { initialsOf } from "../data/extras.js";
import { t } from "../strings.js";

export function PartnerAvatar({
  persona,
  size = "md",
  className,
}: {
  persona: Scenario["persona"];
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "grid shrink-0 place-items-center rounded-full bg-sprechen-soft font-bold text-ink",
        size === "lg" ? "size-14 text-xl" : "size-11 text-base",
        className,
      )}
    >
      {persona ? initialsOf(persona.name) : <MessageCircle className="size-5 text-sprechen" />}
    </span>
  );
}

export function RegisterTag({ register, className }: { register: "du" | "Sie"; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-xs bg-surface-2 px-1.5 py-0.5 font-semibold text-ink-2 text-xs leading-none",
        className,
      )}
    >
      <span aria-hidden="true">{t.registerTag(register)}</span>
      <span className="sr-only">{t.registerTagSr(register)}</span>
    </span>
  );
}
