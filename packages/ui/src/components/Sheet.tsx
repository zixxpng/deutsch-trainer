import { type RefObject, useRef } from "react";
import { Modal, ModalOverlay } from "react-aria-components";
import { useDragToDismiss } from "../motion/drag.js";
import { OverlayBody, type OverlayProps } from "./Dialog.js";

/** The handle strip at the top of the phone sheet: drag it down to close (task 1.4). */
function DragHandle({ panel, onDismiss }: { panel: RefObject<HTMLElement | null>; onDismiss: () => void }) {
  const handlers = useDragToDismiss(panel, onDismiss);
  return (
    // Pointer-only affordance; keyboard and screen reader users close with Escape or the close button.
    <div
      aria-hidden="true"
      data-sheet-handle=""
      {...handlers}
      className="-mx-5 -mt-2 flex h-7 shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing md:hidden"
    >
      <div className="h-1 w-10 rounded-full bg-line" />
    </div>
  );
}

/**
 * A modal panel for settings, filters and details: a bottom drawer on phones, a side panel from 768 px.
 * Same behaviour as Dialog (focus trap, Escape, return focus). On phones the handle strip drags the sheet down;
 * pulled far or fast enough it closes, otherwise it springs back.
 */
export function Sheet({ isDismissable = true, isOpen, onOpenChange, ...props }: OverlayProps) {
  const panel = useRef<HTMLDivElement>(null);
  return (
    <ModalOverlay
      isDismissable={isDismissable}
      {...(isOpen !== undefined ? { isOpen } : {})}
      {...(onOpenChange ? { onOpenChange } : {})}
      className={
        "fixed inset-0 z-50 flex items-end justify-center bg-scrim md:items-stretch md:justify-end " +
        "data-entering:animate-fade-in data-exiting:animate-fade-out"
      }
    >
      {({ state }) => (
        <Modal
          ref={panel}
          className={
            "flex max-h-[86dvh] w-full flex-col overflow-auto rounded-t-xl bg-surface px-5 pt-2 shadow-overlay " +
            "pb-[calc(1.25rem+env(safe-area-inset-bottom))] will-change-transform " +
            "md:h-full md:max-h-none md:max-w-md md:rounded-t-none md:rounded-l-xl md:pt-5 " +
            "data-entering:animate-slide-up data-exiting:animate-slide-down " +
            "md:data-entering:animate-slide-in-end md:data-exiting:animate-slide-out-end"
          }
        >
          {isDismissable ? (
            <DragHandle panel={panel} onDismiss={() => state.close()} />
          ) : (
            <div aria-hidden="true" className="mx-auto mt-1 mb-2 h-1 w-10 shrink-0 rounded-full bg-line md:hidden" />
          )}
          <OverlayBody {...props} />
        </Modal>
      )}
    </ModalOverlay>
  );
}
