// @dt/ui: design tokens (styles/*.css) and the shared components of Deutsch-Trainer. Owned by WS-01.
// Every component is built on React Aria Components (keyboard, focus, screen reader semantics) and styled only
// with the tokens. Built-in German strings live in strings.ts.

export { AudioPlayerBar, type AudioPlayerBarProps } from "./components/AudioPlayerBar.js";
export { type Article, ArticleTag, LevelBadge, type LevelBadgeProps } from "./components/Badges.js";
export {
  Button,
  ButtonLink,
  type ButtonLinkProps,
  type ButtonProps,
  type ButtonVariant,
  IconButton,
  type IconButtonProps,
} from "./components/Button.js";
export { Card, type CardProps, type CardTone } from "./components/Card.js";
export { Bars, type BarsProps, type Datum, Sparkline, type SparklineProps } from "./components/Charts.js";
export { ChatBubble, type ChatBubbleProps, ChatLog } from "./components/Chat.js";
export { Chip, ChipGroup } from "./components/Chip.js";
export { Dialog, DialogTrigger, type OverlayProps } from "./components/Dialog.js";
export {
  EmptyState,
  type EmptyStateProps,
  InProgressState,
  type InProgressStateProps,
} from "./components/EmptyState.js";
export {
  Figure,
  type FigureProps,
  Meter,
  type MeterProps,
  type WeekDay,
  WeekStrip,
  type WeekStripProps,
} from "./components/DataMarks.js";
export {
  type AnswerStatus,
  ChoiceGroup,
  type ChoiceGroupProps,
  ChoiceOption,
  type ChoiceOptionProps,
  ExerciseFrame,
  type ExerciseFrameProps,
  ExerciseSentence,
  Gap,
  Tile,
  TileGroup,
  type TileProps,
  type TileState,
} from "./components/Exercise.js";
export { FeedbackPanel, type FeedbackPanelProps, feedbackMotion, type Verdict } from "./components/FeedbackPanel.js";
export {
  fieldClass,
  SearchField,
  type SearchFieldProps,
  TextArea,
  type TextAreaProps,
  TextField,
  type TextFieldProps,
} from "./components/Fields.js";
export { Flashcard, type FlashcardProps } from "./components/Flashcard.js";
export { Link, type LinkProps } from "./components/Link.js";
export { List, ListItem, type ListItemProps, type ListProps } from "./components/ListItem.js";
export { resetStaggerKeys, STAGGER_WINDOW_MS, shouldStagger, useFirstLoadStagger } from "./motion/stagger.js";
export { Popover, type PopoverProps } from "./components/Popover.js";
export {
  ProgressBar,
  type ProgressBarProps,
  ProgressRing,
  type ProgressRingProps,
  type ProgressTone,
  StepProgress,
  type StepProgressProps,
  type StepResult,
} from "./components/Progress.js";
export { Section, type SectionProps } from "./components/Section.js";
export {
  SegmentedControl,
  type SegmentedControlProps,
  type SegmentedOption,
} from "./components/SegmentedControl.js";
export { Sheet } from "./components/Sheet.js";
export { Loading, Skeleton, SkeletonText } from "./components/Skeleton.js";
export { StatTile, type StatTileProps } from "./components/StatTile.js";
export { Tab, TabList, TabPanel, Tabs } from "./components/Tabs.js";
export {
  createToastQueue,
  showToast,
  type ToastData,
  type ToastQueue,
  ToastRegion,
  type ToastRegionProps,
  toastQueue,
} from "./components/Toast.js";
export { Toggle, type ToggleProps } from "./components/Toggle.js";
export { Tooltip, TooltipTrigger } from "./components/Tooltip.js";
export { UmlautBar, type UmlautBarProps, upperOf } from "./components/UmlautBar.js";
export { WordPopover, type WordEntryView, type WordPopoverProps } from "./components/WordPopover.js";
export {
  BackButton,
  type BackTarget,
  DashboardCell,
  type DashboardCellProps,
  DashboardGrid,
  type DashboardGridProps,
  ListPage,
  type ListPageProps,
  MasterDetail,
  type MasterDetailProps,
  PageHeader,
  type PageHeaderProps,
  ReaderLayout,
  type ReaderLayoutProps,
  SessionLayout,
  type SessionLayoutProps,
} from "./layouts/Layouts.js";
export { type AppChrome, AppChromeContext, useAppChrome } from "./shell/chrome.js";
export {
  AppHeader,
  type AppHeaderProps,
  BrandLink,
  BrandMark,
  DailyStatus,
  type DailyStatusProps,
  SearchButton,
  type SearchButtonProps,
  SkipLink,
} from "./shell/Header.js";
export {
  NavRail,
  type NavRailProps,
  type ShellNavItem,
  SubNav,
  type SubNavProps,
  TabBar,
  type TabBarProps,
} from "./shell/Nav.js";
export { ProfileMenu, type ProfileMenuProps } from "./shell/ProfileMenu.js";
export {
  InstallCard,
  type InstallCardProps,
  type InstallState,
  OfflineBadge,
  type OfflineBadgeProps,
} from "./shell/Pwa.js";
export {
  SearchDialog,
  type SearchDialogProps,
  type SearchResult,
  type SearchResultGroup,
  type SearchStatus,
} from "./shell/SearchDialog.js";
export {
  applyComfort,
  type AttributeTarget,
  COMFORT_ATTRIBUTES,
  COMFORT_KEYS,
  COMFORT_SETTINGS_KEY,
  COMFORT_STORAGE_KEY,
  COMFORT_VALUES,
  type ComfortKey,
  type ComfortPrefs,
  comfortAttributes,
  comfortValidator,
  type ContrastChoice,
  DEFAULT_COMFORT,
  FONT_SIZE_PERCENT,
  type FontSizeChoice,
  type MotionChoice,
  parseComfort,
  prepaintScript,
  sameComfort,
  type SpacingChoice,
  type ThemeChoice,
} from "./comfort/comfort.js";
export {
  ComfortSettingsForm,
  type ComfortSettingsFormProps,
  type ComfortStrings,
} from "./comfort/ComfortSettingsForm.js";
export { cx } from "./lib/cx.js";
export {
  SECTION_TONES,
  type SectionTone,
  TONE_CLASSES,
  type ToneClasses,
  sectionScope,
  toneClasses,
} from "./lib/section.js";
export { countWords, formatTime, insertAtCursor } from "./lib/text.js";
export { formatRate, uiStrings } from "./strings.js";
export { COLOR_TOKENS, type ColorToken, TEXT_STYLES } from "./tokens/names.js";
export {
  AVATARS,
  Avatar,
  type AvatarName,
  type AvatarProps,
  EMOJI,
  Emoji,
  type EmojiName,
  type EmojiProps,
  type EmojiSize,
  EmojiWell,
  type EmojiWellProps,
  isAvatarName,
  type WellTone,
} from "./emoji/Emoji.js";
export { Celebration, type CelebrationProps, Confetti } from "./emoji/Celebration.js";
