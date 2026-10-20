import { SearchField, TextArea, TextField, UmlautBar } from "@dt/ui";
import { useRef, useState } from "react";
import { Demo, DemoGroup } from "./parts.js";

export function InputsDemo() {
  const answerRef = useRef<HTMLInputElement>(null);
  const [answer, setAnswer] = useState("");
  return (
    <DemoGroup title="Eingabe">
      <Demo title="TextField" note="Normal, als Antwortfeld (Serif), mit Fehler, deaktiviert.">
        <div className="grid max-w-2xl gap-4 md:grid-cols-2">
          <TextField label="Dein Name" description="So reden wir dich in der App an." placeholder="z. B. Ada" />
          <TextField label="Antwort" variant="answer" placeholder="Partizip II" />
          <TextField
            label="E-Mail für die Sicherung"
            isInvalid
            errorMessage="Das sieht nicht wie eine E-Mail aus."
            defaultValue="ada@"
          />
          <TextField label="Gerätename" isDisabled defaultValue="Laptop" />
        </div>
      </Demo>

      <Demo title="TextArea mit Wortzähler">
        <TextArea
          className="max-w-2xl"
          label="Schreib eine E-Mail an Frau Keller"
          description="Bitte um einen neuen Termin und nenne einen Grund."
          variant="answer"
          minWords={40}
          maxWords={80}
          defaultValue="Liebe Frau Keller, leider kann ich am Montag nicht kommen, weil ich arbeiten muss."
        />
      </Demo>

      <Demo
        title="UmlautBar"
        note="Fügt an der Cursorposition ein; Umschalt oder die Pfeiltaste für einen Großbuchstaben."
      >
        <div className="flex max-w-md flex-col gap-2">
          <TextField
            label="Ergänze das Wort"
            variant="answer"
            value={answer}
            onChange={setAnswer}
            inputRef={answerRef}
            placeholder="M_dchen"
          />
          <UmlautBar targetRef={answerRef} />
        </div>
      </Demo>

      <Demo title="SearchField">
        <SearchField className="max-w-md" label="Wörterbuch" placeholder="Wort suchen" />
      </Demo>
    </DemoGroup>
  );
}
