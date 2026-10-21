import type { ChunkData, ChunkId } from "@dt/content";
import { useCallback, useEffect, useState } from "react";
import { contentSource } from "./content.js";

export type ChunkStatus<T> =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "ready"; data: T };

/** Loads one content chunk (cached by the content source); `null` loads nothing. */
export function useChunk<I extends ChunkId>(id: I | null): ChunkStatus<ChunkData<I>> {
  const [state, setState] = useState<{ id: I | null; data?: ChunkData<I>; failed?: boolean }>({ id: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    void attempt;
    if (id === null) return;
    let live = true;
    contentSource()
      .load(id)
      .then(
        (data) => live && setState({ id, data }),
        () => live && setState({ id, failed: true }),
      );
    return () => {
      live = false;
    };
  }, [id, attempt]);
  const retry = useCallback(() => {
    setState({ id: null });
    setAttempt((n) => n + 1);
  }, []);
  if (state.id === id && state.data !== undefined) return { status: "ready", data: state.data };
  if (state.id === id && state.failed) return { status: "error", retry };
  return { status: "loading" };
}
