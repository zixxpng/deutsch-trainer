// Lucide icons by the names FeatureManifest.nav.icon uses. Unknown names fall back to BookMarked.

import {
  BookMarked,
  BookOpen,
  Calendar,
  Compass,
  Dumbbell,
  Glasses,
  GraduationCap,
  Headphones,
  Layers,
  Library,
  type LucideIcon,
  MessageSquare,
  Mic,
  User,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  BookMarked,
  BookOpen,
  Calendar,
  Compass,
  Dumbbell,
  Glasses,
  GraduationCap,
  Headphones,
  Layers,
  Library,
  MessageSquare,
  Mic,
  User,
};

export function iconFor(name: string): LucideIcon {
  return ICONS[name] ?? BookMarked;
}
