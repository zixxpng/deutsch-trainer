import {
  AudioPlayerBar,
  Button,
  ChatBubble,
  ChatLog,
  ChoiceGroup,
  ChoiceOption,
  ExerciseFrame,
  ExerciseSentence,
  FeedbackPanel,
  Flashcard,
  Gap,
  LevelBadge,
  Tile,
  TileGroup,
  WordPopover,
} from "@dt/ui";
import { useEffect, useState } from "react";
import { Demo, DemoGroup } from "./parts.js";

const OPTIONS = ["hätte", "habe", "hatte", "hätten"] as const;
const ANSWER = "hätte";

function ChoiceExercise() {
  const [picked, setPicked] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const status = (o: string) => (!checked ? undefined : o === ANSWER ? "correct" : o === picked ? "wrong" : undefined);
  return (
    <ExerciseFrame
      meta={
        <>
          <span className="flex items-center gap-2">
            Konjunktiv II <LevelBadge level="B1" />
          </span>
          <span>3 von 10</span>
        </>
      }
      prompt="Ergänze im Konjunktiv II."
      feedback={
        checked && (
          <FeedbackPanel
            verdict={picked === ANSWER ? "correct" : "wrong"}
            {...(picked && picked !== ANSWER ? { yourAnswer: picked } : {})}
            solution={
              <>
                Wenn ich mehr Zeit <mark>hätte</mark>, würde ich öfter lesen.
              </>
            }
            explanation="Eine irreale Bedingung steht im Konjunktiv II: haben wird zu hätte."
          />
        )
      }
      actions={
        checked ? (
          <Button
            size="lg"
            onPress={() => {
              setChecked(false);
              setPicked(null);
            }}
          >
            Weiter
          </Button>
        ) : (
          <Button size="lg" isDisabled={picked === null} onPress={() => setChecked(true)}>
            Prüfen
          </Button>
        )
      }
    >
      <ExerciseSentence>
        Wenn ich mehr Zeit <Gap>{picked ?? ""}</Gap>, würde ich öfter lesen.
      </ExerciseSentence>
      <ChoiceGroup label="Wähle die richtige Form" columns={2} value={picked} onChange={setPicked} isDisabled={checked}>
        {OPTIONS.map((o, i) => {
          const s = status(o);
          return (
            <ChoiceOption key={o} value={o} shortcut={String(i + 1)} {...(s ? { status: s } : {})}>
              {o}
            </ChoiceOption>
          );
        })}
      </ChoiceGroup>
    </ExerciseFrame>
  );
}

const WORDS = ["Gestern", "habe", "ich", "lange", "gearbeitet"];
const SHUFFLED = [3, 1, 4, 0, 2];

function TilesExercise() {
  const [placed, setPlaced] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const correct = placed.every((w, i) => w === i) && placed.length === WORDS.length;
  return (
    <ExerciseFrame
      prompt="Bilde einen Satz."
      feedback={checked && <FeedbackPanel verdict={correct ? "correct" : "wrong"} solution={WORDS.join(" ")} />}
      actions={
        <Button
          size="lg"
          isDisabled={placed.length < WORDS.length}
          onPress={() => {
            if (checked) setPlaced([]);
            setChecked(!checked);
          }}
        >
          {checked ? "Nochmal" : "Prüfen"}
        </Button>
      }
    >
      <TileGroup label="Dein Satz" tone="answer">
        {placed.map((w, i) => (
          <Tile
            key={w}
            state={checked ? (w === i ? "correct" : "wrong") : "placed"}
            isDisabled={checked}
            onPress={() => setPlaced((p) => p.filter((x) => x !== w))}
          >
            {WORDS[w]}
          </Tile>
        ))}
      </TileGroup>
      <TileGroup label="Wörter">
        {SHUFFLED.map((w) => (
          <Tile key={w} state={placed.includes(w) ? "used" : "idle"} onPress={() => setPlaced((p) => [...p, w])}>
            {WORDS[w]}
          </Tile>
        ))}
      </TileGroup>
    </ExerciseFrame>
  );
}

function Player() {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(83);
  const [rate, setRate] = useState(1);
  const duration = 296;
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setTime((t) => Math.min(duration, t + rate)), 1000);
    return () => window.clearInterval(id);
  }, [playing, rate]);
  return (
    <AudioPlayerBar
      className="max-w-xl"
      title="Hörtext 3: Am Bahnhof"
      subtitle="Eigene Aufnahme, B1"
      isPlaying={playing}
      onPlayPause={() => setPlaying((p) => !p)}
      currentTime={time}
      duration={duration}
      onSeek={setTime}
      onBack={() => setTime((t) => Math.max(0, t - 5))}
      rate={rate}
      onRateChange={setRate}
    />
  );
}

export function LearningDemo() {
  const [saved, setSaved] = useState(false);
  return (
    <DemoGroup title="Lernen">
      <Demo
        title="ExerciseFrame, ChoiceOption, Gap"
        note="Wählen, prüfen, Rückmeldung; die Aktionsleiste bleibt unten sichtbar."
      >
        <ChoiceExercise />
      </Demo>

      <Demo title="Tile" note="Wörter antippen, um den Satz zu bauen; nochmal antippen nimmt sie zurück.">
        <TilesExercise />
      </Demo>

      <Demo title="ChatBubble">
        <div className="max-w-xl rounded-lg bg-surface shadow-card p-4">
          <ChatLog label="Rollenspiel beim Bürgeramt">
            <ChatBubble from="partner" name="Frau Keller">
              Guten Tag! Was kann ich für Sie tun?
            </ChatBubble>
            <ChatBubble from="learner">Ich möchte mich ummelden. Ich bin letzte Woche umgezogen.</ChatBubble>
            <ChatBubble from="coach">Gut: höfliche Form mit „möchte“.</ChatBubble>
            <ChatBubble from="partner" name="Frau Keller" isTyping />
          </ChatLog>
        </div>
      </Demo>

      <Demo title="Flashcard" note="Umdrehen per Tippen auf die Karte oder mit der Taste; ohne Bewegung sofort.">
        <Flashcard
          className="max-w-sm"
          front={
            <>
              <span className="text-ink-2 text-sm">Wie heißt der Artikel?</span>
              <span className="font-serif text-3xl">Fenster</span>
            </>
          }
          back={
            <>
              <span className="font-serif text-3xl">das Fenster</span>
              <span className="text-ink-2 text-sm">Plural: die Fenster</span>
            </>
          }
        />
      </Demo>

      <Demo title="AudioPlayerBar" note="Nur die Oberfläche; Wiedergabe kommt von der Funktion, die sie nutzt.">
        <Player />
      </Demo>

      <Demo title="WordPopover" note="Wörter im Text antippen; Inhalte liefert später das Wörterbuch (WS-12).">
        <p className="type-reading max-w-reader">
          Am Samstag öffnet die{" "}
          <WordPopover
            word="Stadtbibliothek"
            entry={{
              lemma: "Stadtbibliothek",
              article: "die",
              plural: "die Stadtbibliotheken",
              grammar: "Nomen",
              meaning: "eine öffentliche Bibliothek, die eine Stadt betreibt",
              example: "Ich leihe mir in der Stadtbibliothek Bücher aus.",
              level: "A2",
            }}
            onSave={() => setSaved(true)}
            isSaved={saved}
          />{" "}
          länger. Wer möchte, kann dort bis 20 Uhr <WordPopover word="lernen" entry={undefined} /> oder{" "}
          <WordPopover word="Zeitungen" entry={null} /> lesen.
        </p>
      </Demo>

      <Demo title="FeedbackPanel" note="Das Urteil in Worten und mit Symbol; Grün und Rot unterstützen nur.">
        <div className="grid gap-3 md:grid-cols-2">
          <FeedbackPanel verdict="correct" solution="Wenn ich Zeit hätte, käme ich." />
          <FeedbackPanel
            verdict="acceptable"
            yourAnswer="Hätte ich Zeit, käme ich."
            solution="Wenn ich Zeit hätte, käme ich."
            explanation="Ohne „wenn“ steht das Verb am Anfang. Beides ist richtig."
          />
          <FeedbackPanel
            verdict="partial"
            yourAnswer="hätet"
            solution="hättet"
            explanation="Nur ein Buchstabe fehlt; bei Endungen ist das oft genau der Grammatikfehler."
            actions={<Button variant="raised">Nur vertippt</Button>}
          />
          <FeedbackPanel
            verdict="wrong"
            yourAnswer="habe"
            solution="hätte"
            explanation="Eine irreale Bedingung steht im Konjunktiv II."
            actions={<Button variant="raised">Meine Antwort stimmt auch</Button>}
          />
        </div>
      </Demo>
    </DemoGroup>
  );
}
