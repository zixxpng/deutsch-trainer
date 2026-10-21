import { Modal, ModalOverlay } from "react-aria-components";
import { OverlayBody, type OverlayProps } from "./Dialog.js";

/**
 * A modal panel for settings, filters and details: a bottom drawer on phones, a side panel from 768 px.
 * Same behaviour as Dialog (focus trap, Escape, return focus). Drag-to-dismiss comes with the motion work (1.4).
 */
export function Sheet({ isDismissable = true, isOpen, onOpenChange, ...props }: OverlayProps) {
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
      <Modal
        className={
          "flex max-h-[86dvh] w-full flex-col overflow-auto rounded-t-xl bg-surface px-5 pt-2 shadow-overlay " +
          "pb-[calc(1.25rem+env(safe-area-inset-bottom))] " +
          "md:h-full md:max-h-none md:max-w-md md:rounded-t-none md:rounded-l-xl md:pt-5 " +
          "data-entering:animate-slide-up data-exiting:animate-slide-down " +
          "md:data-entering:animate-slide-in-end md:data-exiting:animate-slide-out-end"
        }
      >
        <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-line md:hidden" />
        <OverlayBody {...props} />
      </Modal>
    </ModalOverlay>
  );
}
