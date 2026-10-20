import { X } from "lucide-react";
import type { ReactNode } from "react";
import {
  Dialog as AriaDialog,
  type DialogProps as AriaDialogProps,
  DialogTrigger,
  Heading,
  Modal,
  ModalOverlay,
} from "react-aria-components";
import { cx } from "../lib/cx.js";
import { uiStrings } from "../strings.js";
import { IconButton } from "./Button.js";

export { DialogTrigger };

type Render = ReactNode | ((opts: { close: () => void }) => ReactNode);
const render = (node: Render, close: () => void) => (typeof node === "function" ? node({ close }) : node);

export interface OverlayProps extends Omit<AriaDialogProps, "children"> {
  title: ReactNode;
  /** One or two sentences under the title. */
  description?: ReactNode;
  children?: Render;
  /** Buttons at the end; a function gets `close`. */
  actions?: Render;
  /** Close on a click outside and on Escape (default). Turn off for decisions the learner must make. */
  isDismissable?: boolean;
  /** Controlled mode, without a DialogTrigger. */
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  closeLabel?: string;
}

/** Shared inner layout of Dialog and Sheet: heading row with a close button, description, body, actions. */
export function OverlayBody({
  title,
  description,
  children,
  actions,
  closeLabel = uiStrings.close,
  className,
  ...props
}: Omit<OverlayProps, "isDismissable" | "isOpen" | "onOpenChange"> & { className?: string }) {
  return (
    <AriaDialog {...props} className={cx("flex flex-col gap-4 outline-none", className)}>
      {({ close }) => (
        <>
          <div className="flex items-start justify-between gap-3">
            <Heading slot="title" className="type-heading pt-2">
              {title}
            </Heading>
            <IconButton label={closeLabel} icon={<X />} onPress={close} tooltip={false} className="-mt-1 -mr-2" />
          </div>
          {description && <p className="-mt-2 text-ink-2">{description}</p>}
          {render(children, close)}
          {actions && <div className="flex flex-wrap justify-end gap-2 pt-1">{render(actions, close)}</div>}
        </>
      )}
    </AriaDialog>
  );
}

/**
 * A modal dialog centred on the screen. Focus moves into it and back to the trigger on close; the page behind is
 * inert. Use inside a DialogTrigger, or controlled with isOpen/onOpenChange.
 */
export function Dialog({ isDismissable = true, isOpen, onOpenChange, ...props }: OverlayProps) {
  return (
    <ModalOverlay
      isDismissable={isDismissable}
      {...(isOpen !== undefined ? { isOpen } : {})}
      {...(onOpenChange ? { onOpenChange } : {})}
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4 data-entering:animate-fade-in data-exiting:animate-fade-out"
    >
      <Modal className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-auto rounded-xl bg-surface p-5 shadow-overlay data-entering:animate-scale-in data-exiting:animate-fade-out">
        <OverlayBody {...props} />
      </Modal>
    </ModalOverlay>
  );
}
