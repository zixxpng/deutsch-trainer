// Drag-to-dismiss for the bottom sheet on phones (WS-01, task 1.4). The panel follows the finger downwards through a
// transform written straight to the element (no React render per frame), and closes when pulled far or fast enough;
// otherwise it springs back. Keyboard and screen reader users close it with Escape or the close button as before.

import { type PointerEvent as ReactPointerEvent, type RefObject, useRef } from "react";

/** Close when pulled past this share of the panel height … */
export const DISMISS_DISTANCE_RATIO = 0.3;
/** … or flicked down faster than this (px/ms) over at least DISMISS_MIN_FLICK px. */
export const DISMISS_VELOCITY = 0.5;
export const DISMISS_MIN_FLICK = 24;

export function shouldDismiss({ distance, velocity, height }: { distance: number; velocity: number; height: number }) {
  if (distance <= 0) return false;
  if (distance >= height * DISMISS_DISTANCE_RATIO) return true;
  return velocity >= DISMISS_VELOCITY && distance >= DISMISS_MIN_FLICK;
}

/** Pulling up past the resting position meets resistance instead of lifting the sheet off the bottom edge. */
export function dragOffset(delta: number): number {
  return delta >= 0 ? delta : -Math.sqrt(-delta) * 2;
}

export function reducedMotion(): boolean {
  if (typeof document === "undefined") return true;
  return (
    document.documentElement.dataset.motion === "reduce" ||
    (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

interface DragState {
  id: number;
  startY: number;
  lastY: number;
  lastT: number;
  velocity: number;
}

export interface DragToDismiss {
  onPointerDown: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => void;
}

/**
 * Handlers for a drag zone (the sheet's handle strip, `touch-action: none`); `panel` is the element that moves.
 * With reduced motion the panel does not follow the finger; a long or fast pull still closes it.
 */
export function useDragToDismiss(panel: RefObject<HTMLElement | null>, onDismiss: () => void): DragToDismiss {
  const drag = useRef<DragState | null>(null);

  const setOffset = (y: number, settle: boolean) => {
    const el = panel.current;
    if (!el) return;
    el.style.transition = settle ? "transform var(--transition-duration-base) var(--ease-out)" : "none";
    el.style.transform = y === 0 ? "" : `translateY(${y}px)`;
  };

  const end = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    const el = panel.current;
    const distance = e.clientY - d.startY;
    if (!cancelled && el && shouldDismiss({ distance, velocity: d.velocity, height: el.offsetHeight })) {
      // Keep the offset: the exit animation (slide-down) continues from where the finger let go.
      if (el.style.transition === "none") el.style.transition = "";
      onDismiss();
    } else {
      setOffset(0, true);
    }
  };

  return {
    onPointerDown(e) {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      drag.current = { id: e.pointerId, startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0 };
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const dt = e.timeStamp - d.lastT;
      if (dt > 0) d.velocity = (e.clientY - d.lastY) / dt;
      d.lastY = e.clientY;
      d.lastT = e.timeStamp;
      if (!reducedMotion()) setOffset(dragOffset(e.clientY - d.startY), false);
    },
    onPointerUp: (e) => end(e, false),
    onPointerCancel: (e) => end(e, true),
  };
}
