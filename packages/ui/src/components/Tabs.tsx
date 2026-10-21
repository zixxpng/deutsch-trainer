import {
  Tab as AriaTab,
  TabList as AriaTabList,
  TabPanel as AriaTabPanel,
  Tabs as AriaTabs,
  type TabListProps,
  type TabPanelProps,
  type TabProps,
  type TabRenderProps,
  type TabsProps,
} from "react-aria-components";
import { withBase } from "../lib/cx.js";

/** Switches between views of the same page (Heute / Archiv / Gespeichert). Arrow keys move between tabs. */
export function Tabs({ className, ...props }: TabsProps) {
  return <AriaTabs {...props} className={withBase(className, "flex flex-col gap-4")} />;
}

/** The row of tabs; scrolls sideways on narrow screens instead of wrapping. */
export function TabList<T extends object>({ className, ...props }: TabListProps<T>) {
  return (
    <AriaTabList
      {...props}
      className={withBase(className, "-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]")}
    />
  );
}

export function Tab({ className, ...props }: TabProps) {
  return (
    <AriaTab
      {...props}
      className={withBase<TabRenderProps>(
        className,
        "relative flex min-h-touch shrink-0 cursor-pointer items-center whitespace-nowrap rounded-md px-3 font-semibold " +
          "text-ink-2 transition-colors duration-fast data-hovered:text-ink data-selected:text-ink " +
          "after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-full after:bg-transparent " +
          "data-selected:after:bg-brand data-disabled:cursor-default data-disabled:opacity-40",
      )}
    />
  );
}

export function TabPanel({ className, ...props }: TabPanelProps) {
  return <AriaTabPanel {...props} className={withBase(className, "rounded-md outline-none")} />;
}
