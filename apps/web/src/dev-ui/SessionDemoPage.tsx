// /dev/session: SessionLayout in the real shell (tab bar, header and rail hidden), for the e2e tests and reviews.

import { Button, ChoiceGroup, ChoiceOption, ExerciseSentence, Gap, IconButton, SessionLayout } from "@dt/ui";
import { Lightbulb } from "lucide-react";
import { useState } from "react";

export function SessionDemoPage() {
  const [answer, setAnswer] = useState<string>("");
  return (
    <SessionLayout
      title="Konjunktiv II"
      progress={{ value: 3, max: 10, label: "3 von 10" }}
      exitHref="/ueben"
      actions={<IconButton label="Tipp anzeigen" icon={<Lightbulb />} />}
      footer={
        <>
          <Button variant="secondary">Überspringen</Button>
          <Button isDisabled={answer === ""}>Prüfen</Button>
        </>
      }
    >
      <p className="font-semibold text-ink-2">Ergänze im Konjunktiv II.</p>
      <ExerciseSentence>
        Wenn ich mehr Zeit <Gap />, würde ich öfter lesen.
      </ExerciseSentence>
      <ChoiceGroup label="Wähle die richtige Form" value={answer} onChange={setAnswer}>
        <ChoiceOption value="hätte">hätte</ChoiceOption>
        <ChoiceOption value="habe">habe</ChoiceOption>
        <ChoiceOption value="hatte">hatte</ChoiceOption>
      </ChoiceGroup>
    </SessionLayout>
  );
}
