// Short retrieval prompts for reference pages without introductory examples in the legacy grammar chunk.
type SelfCheck = { prompt: string; solution: string; explanation: string };

export const selfChecks: Readonly<Record<string, SelfCheck | undefined>> = {
  r_signal: {
    prompt: "Den oder dem? Ich zeige ___ Gast sein Zimmer.",
    solution: "Ich zeige dem Gast sein Zimmer.",
    explanation: "Wem zeige ich etwas? Dem Gast. Der Empfänger steht im Dativ. Was zeige ich ihm? Sein Zimmer.",
  },
  r_ein: {
    prompt: "Mein oder meinen? Ich suche ___ Hausschlüssel.",
    solution: "Ich suche meinen Hausschlüssel.",
    explanation:
      "„Der Hausschlüssel“ ist maskulin. Wen oder was suche ich? Im Akkusativ wird aus „mein“ hier „meinen“, genau wie aus „ein“ „einen“ wird.",
  },
  r_nomen: {
    prompt: "Gäste oder Gästen? Wir sprechen mit den ___.",
    solution: "Wir sprechen mit den Gästen.",
    explanation:
      "„Mit“ verlangt den Dativ. Aus „die Gäste“ wird „den Gästen“. Endet der Plural schon auf -n oder -s, kommt kein weiteres -n dazu, etwa bei „mit den Eltern“ und „mit den Fans“.",
  },
  r_pron: {
    prompt: "Ihr oder ihrer? Mia sucht den Weg. Ich helfe ___.",
    solution: "Ich helfe ihr.",
    explanation:
      "„Helfen“ verlangt den Dativ. „Ihr“ steht hier für Mia. In „Ich helfe ihrer Schwester“ zeigt „ihrer“, wessen Schwester gemeint ist.",
  },
  r_kette: {
    prompt: "Frischem oder frischen? Ich trinke Tee mit ___ Ingwer.",
    solution: "Ich trinke Tee mit frischem Ingwer.",
    explanation:
      "„Mit“ verlangt den Dativ. „Der Ingwer“ ist maskulin. Ohne Artikel trägt das Adjektiv die Endung -em. Mit Artikel heißt es „mit dem frischen Ingwer“.",
  },
  r_verg: {
    prompt:
      "Der Zug fuhr um acht ab. Um fünf nach acht kam ich an. Wie erzählst du das mit „als“ und dem Plusquamperfekt?",
    solution: "Als ich ankam, war der Zug schon abgefahren.",
    explanation:
      "Die Abfahrt lag vor meiner Ankunft. Dafür nimmst du das Plusquamperfekt. Aus „ist abgefahren“ wird „war abgefahren“.",
  },
  r_konj2: {
    prompt: "Du hast heute keine Zeit. Wie ergänzt du den Wunsch mit „haben“? Wenn ich doch mehr Zeit ___!",
    solution: "Wenn ich doch mehr Zeit hätte!",
    explanation:
      "„Hätte“ drückt den unerfüllten Wunsch aus. „Hatte“ erzählt dagegen von früher, etwa in „Gestern hatte ich mehr Zeit“.",
  },
  r_modal: {
    prompt: "Wie sagst du „Ich muss länger arbeiten“ im Perfekt?",
    solution: "Ich habe länger arbeiten müssen.",
    explanation: "Neben dem Infinitiv „arbeiten“ bleibt auch „müssen“ im Infinitiv. „Habe“ zeigt die Person an.",
  },
  r_lassen: {
    prompt: "Du bringst dein Rad in die Werkstatt. Wie sagst du mit „lassen“, dass jemand es für dich repariert?",
    solution: "Ich lasse mein Rad reparieren.",
    explanation:
      "Du gibst den Auftrag. Die Werkstatt repariert das Rad. Wenn du es selbst machst, sagst du „Ich repariere mein Rad“.",
  },
  r_wechsel: {
    prompt: "Im oder in den? Der Hund ist schon im Park. Er läuft ___ Park im Kreis.",
    solution: "Er läuft im Park im Kreis.",
    explanation:
      "Wo läuft er? Im Park. Trotz der Bewegung steht hier der Dativ. In „Er läuft in den Park“ ist der Park das Ziel. Dann brauchst du den Akkusativ.",
  },
  r_ns: {
    prompt: "Beginne mit „Weil“. Ich nehme den Bus, weil es heute regnet.",
    solution: "Weil es heute regnet, nehme ich den Bus.",
    explanation:
      "„Regnet“ schließt den Nebensatz ab. Der ganze Nebensatz besetzt die erste Stelle. Direkt nach dem Komma folgt deshalb „nehme“.",
  },
  r_ka: {
    prompt: "„Ich nehme“ oder „nehme ich“? Es regnet. Deshalb ___ den Bus.",
    solution: "Es regnet. Deshalb nehme ich den Bus.",
    explanation:
      "„Deshalb“ steht an erster Stelle. Das Verb „nehme“ folgt an zweiter Stelle. Mit „denn“ kannst du den Grund nachschieben. Dann heißt es „Ich nehme den Bus, denn es regnet“.",
  },
  r_rel: {
    prompt: "Den oder dem? Das ist der Nachbar, ___ ich oft helfe.",
    solution: "Das ist der Nachbar, dem ich oft helfe.",
    explanation:
      "Denk an den Satz „Ich helfe dem Nachbarn“. „Helfen“ verlangt den Dativ. Bei „sehen“ brauchst du den Akkusativ, also „der Nachbar, den ich oft sehe“.",
  },
  r_kon2: {
    prompt: "Allerdings oder stattdessen? Wir haben die Wanderung abgesagt. ___ gehen wir ins Kino.",
    solution: "Wir haben die Wanderung abgesagt. Stattdessen gehen wir ins Kino.",
    explanation:
      "Der Kinobesuch ersetzt die Wanderung. „Allerdings“ leitet eine Einschränkung ein. „Wir gehen ins Kino. Allerdings gibt es nur noch Plätze ganz vorn.“",
  },
};
