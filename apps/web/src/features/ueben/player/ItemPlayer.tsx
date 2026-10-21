// Chooses the renderer for the engine's pick: the presentation (`mode:*` tags, chosen by the engine) for generic
// items, the trainer mode for Kasus phrases and the pronoun drill.

import type { Pick } from "@dt/engine/light";
import { useState } from "react";
import { ChoicePlayer } from "./ChoicePlayer.js";
import { KasusCasePlayer, KasusSpeakPlayer, KasusSpotPlayer, KasusTapPlayer, KasusTypePlayer } from "./KasusPlayers.js";
import { SpeakPlayer } from "./SpeakPlayer.js";
import { TilesPlayer } from "./TilesPlayer.js";
import { TypePlayer } from "./TypePlayer.js";
import { WritePlayer } from "./WritePlayer.js";
import type { PlayerProps } from "./types.js";

export function ItemPlayer({ pick, ...props }: Omit<PlayerProps, "exercise"> & { pick: Pick }) {
  const [switched, setSwitched] = useState(false);
  const ex = pick.exercise;
  const common = { ...props, exercise: ex };

  if (pick.track === "topic") {
    switch (pick.mode) {
      case "tap":
        return <KasusTapPlayer {...common} />;
      case "type":
        return <KasusTypePlayer {...common} />;
      case "case":
        return <KasusCasePlayer {...common} />;
      case "spot":
        return <KasusSpotPlayer {...common} spot={pick.spot ?? { alt: -1, word: null }} />;
      case "speak":
        return <KasusSpeakPlayer {...common} />;
      case "mine":
        return <TypePlayer {...common} />;
      case "pron":
        return <ChoicePlayer {...common} />;
    }
  }

  // "Weiß ich nicht, Auswahl zeigen": the same item as a choice, recorded in the choose mode (legacy `forceMode`)
  const hasOptions = ex.kind === "choice" || (ex.kind === "gap" && !!ex.options?.length);
  if (switched) return <ChoicePlayer {...common} switched />;
  const onSwitch = hasOptions ? () => setSwitched(true) : undefined;
  switch (pick.presentation) {
    case "speak-aloud":
      return <SpeakPlayer {...common} />;
    case "tiles":
      return <TilesPlayer {...common} />;
    case "type":
      return <TypePlayer {...common} onSwitch={onSwitch} />;
    case "write":
      return <WritePlayer {...common} onSwitch={onSwitch} />;
    default:
      return <ChoicePlayer {...common} />;
  }
}
