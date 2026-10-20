import { type RenderOptions, type RenderResult, render } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import type { ReactElement, ReactNode } from "react";
import { I18nProvider } from "react-aria-components";

/** Renders inside a German locale, as the app does, and returns a user-event instance. */
export function renderDe(ui: ReactElement, options?: RenderOptions): RenderResult & { user: UserEvent } {
  const wrapper = ({ children }: { children: ReactNode }) => <I18nProvider locale="de-DE">{children}</I18nProvider>;
  return { user: userEvent.setup(), ...render(ui, { wrapper, ...options }) };
}
