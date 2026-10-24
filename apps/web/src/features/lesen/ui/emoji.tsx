// Lesen's pictures: one name per topic, source and stat, drawn in a round tinted well. The names are those of the
// shared 3D emoji set (@dt/ui EmojiWell, design thread "Lavendel live"); until that set is on main, the same names
// draw a line icon in the well, so switching is this one file.

import { type SectionTone, cx, toneClasses } from "@dt/ui";
import {
  Bike,
  Bird,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Cat,
  ClipboardPaste,
  Coffee,
  Compass,
  Feather,
  Flame,
  Globe,
  Goal,
  GraduationCap,
  Headphones,
  Hourglass,
  Library,
  Lightbulb,
  type LucideIcon,
  MessageCircle,
  Newspaper,
  NotebookPen,
  PartyPopper,
  PenLine,
  Puzzle,
  Salad,
  Smartphone,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Target,
  TrainFront,
  TreePalm,
  Trees,
  Trophy,
} from "lucide-react";

export type LesenEmojiName =
  | "bicycle"
  | "books"
  | "brain"
  | "briefcase"
  | "bulb"
  | "cat"
  | "clipboard"
  | "coffee"
  | "compass"
  | "fire"
  | "globe"
  | "gradcap"
  | "headphone"
  | "hourglass"
  | "memo"
  | "newspaper"
  | "openbook"
  | "owl"
  | "palm"
  | "party"
  | "pencil"
  | "phone"
  | "puzzle"
  | "robot"
  | "salad"
  | "seedling"
  | "soccer"
  | "sparkles"
  | "speech"
  | "star"
  | "sun"
  | "target"
  | "thinking"
  | "train"
  | "tree"
  | "trophy"
  | "writing";

const ICON: Record<LesenEmojiName, LucideIcon> = {
  bicycle: Bike,
  books: Library,
  brain: Brain,
  briefcase: Briefcase,
  bulb: Lightbulb,
  cat: Cat,
  clipboard: ClipboardPaste,
  coffee: Coffee,
  compass: Compass,
  fire: Flame,
  globe: Globe,
  gradcap: GraduationCap,
  headphone: Headphones,
  hourglass: Hourglass,
  memo: NotebookPen,
  newspaper: Newspaper,
  openbook: BookOpen,
  owl: Bird,
  palm: TreePalm,
  party: PartyPopper,
  pencil: PenLine,
  phone: Smartphone,
  puzzle: Puzzle,
  robot: Bot,
  salad: Salad,
  seedling: Sprout,
  soccer: Goal,
  sparkles: Sparkles,
  speech: MessageCircle,
  star: Star,
  sun: Sun,
  target: Target,
  thinking: Lightbulb,
  train: TrainFront,
  tree: Trees,
  trophy: Trophy,
  writing: Feather,
};

/** A steady tint per picture, so the same topic always has the same colour. */
const TONE: Record<LesenEmojiName, SectionTone | "brand" | "hl"> = {
  bicycle: "ueben",
  books: "sprechen",
  brain: "medien",
  briefcase: "kurs",
  bulb: "hl",
  cat: "kurs",
  clipboard: "brand",
  coffee: "kurs",
  compass: "ueben",
  fire: "kurs",
  globe: "sprechen",
  gradcap: "brand",
  headphone: "medien",
  hourglass: "kurs",
  memo: "brand",
  newspaper: "sprechen",
  openbook: "brand",
  owl: "kurs",
  palm: "ueben",
  party: "medien",
  pencil: "medien",
  phone: "medien",
  puzzle: "ueben",
  robot: "sprechen",
  salad: "ueben",
  seedling: "ueben",
  soccer: "sprechen",
  sparkles: "hl",
  speech: "brand",
  star: "hl",
  sun: "hl",
  target: "medien",
  thinking: "hl",
  train: "sprechen",
  tree: "ueben",
  trophy: "hl",
  writing: "brand",
};

const SIZE = {
  sm: { well: "size-9", icon: "size-4" },
  md: { well: "size-11", icon: "size-5" },
  lg: { well: "size-14", icon: "size-6" },
  xl: { well: "size-20", icon: "size-9" },
} as const;

export function LesenEmoji({
  name,
  size = "md",
  surface,
  label,
  className,
}: {
  name: LesenEmojiName;
  size?: keyof typeof SIZE;
  /** A white well (on a tinted panel) instead of the picture's own tint. */
  surface?: boolean;
  /** Spoken name; omit when the text next to it says the same (the usual case). */
  label?: string;
  className?: string;
}) {
  const Icon = ICON[name];
  const tone = TONE[name];
  const tint =
    tone === "brand"
      ? "bg-brand-soft text-brand"
      : tone === "hl"
        ? "bg-hl-soft text-kurs"
        : cx(toneClasses(tone)?.soft, toneClasses(tone)?.icon);
  return (
    <span
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cx(
        "grid shrink-0 place-items-center rounded-full",
        SIZE[size].well,
        surface ? "bg-surface text-brand shadow-xs" : tint,
        className,
      )}
    >
      <Icon strokeWidth={2} className={SIZE[size].icon} />
    </span>
  );
}
