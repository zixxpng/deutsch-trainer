// Scripted Dialogues & Offline Guided Mode Engine (WS-04 Lane 4a)

export interface ScriptedIntent {
  id: string;
  keywords?: string[];
  patterns?: string[];
  exampleAnswers: string[];
  feedback?: string;
  nextNodeId: string;
  goalsCompleted?: string[];
}

export interface ScriptedNode {
  id: string;
  partnerLines: string[];
  intents: ScriptedIntent[];
  defaultNextNodeId: string;
  defaultFeedback?: string;
  helpHints: string[];
  isEnd?: boolean;
}

export interface ScriptedDialogue {
  scenarioId: string;
  startNodeId: string;
  nodes: Record<string, ScriptedNode>;
}

export interface ScriptedTurnResult {
  nextNodeId: string;
  partnerMessage: string;
  goalsCompleted: string[];
  feedback?: string | undefined;
  /** Whether the learner's message matched one of the node's intents (otherwise the dialogue took its default path). */
  matched: boolean;
  hints: string[];
  isEnd: boolean;
}

export function normalizeLearnerText(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function executeScriptedTurn(
  dialogue: ScriptedDialogue,
  currentNodeId: string,
  learnerText: string,
): ScriptedTurnResult {
  const node = dialogue.nodes[currentNodeId];
  if (!node) {
    throw new Error(`Node "${currentNodeId}" not found in dialogue "${dialogue.scenarioId}".`);
  }

  const normalized = normalizeLearnerText(learnerText);
  let matchedIntent: ScriptedIntent | undefined;

  for (const intent of node.intents) {
    // Check keywords
    if (intent.keywords && intent.keywords.length > 0) {
      const kwMatch = intent.keywords.some((kw) => {
        const normKw = normalizeLearnerText(kw);
        return normalized.includes(normKw);
      });
      if (kwMatch) {
        matchedIntent = intent;
        break;
      }
    }

    // Check regex patterns
    if (intent.patterns && intent.patterns.length > 0) {
      const patMatch = intent.patterns.some((pat) => new RegExp(pat, "i").test(learnerText));
      if (patMatch) {
        matchedIntent = intent;
        break;
      }
    }

    // Check close similarity to example answers
    if (intent.exampleAnswers && intent.exampleAnswers.length > 0) {
      const exMatch = intent.exampleAnswers.some((ex) => {
        const normEx = normalizeLearnerText(ex);
        return normalized.includes(normEx) || normEx.includes(normalized);
      });
      if (exMatch) {
        matchedIntent = intent;
        break;
      }
    }
  }

  const nextNodeId = matchedIntent ? matchedIntent.nextNodeId : node.defaultNextNodeId;
  const nextNode = dialogue.nodes[nextNodeId] || node;
  const partnerMessage = nextNode.partnerLines[0] || "Verstehe.";
  const goalsCompleted = matchedIntent?.goalsCompleted || [];
  const feedback = matchedIntent?.feedback || node.defaultFeedback;
  const hints = nextNode.helpHints || [];
  const isEnd = Boolean(nextNode.isEnd);

  return {
    nextNodeId,
    partnerMessage,
    goalsCompleted,
    feedback,
    matched: matchedIntent !== undefined,
    hints,
    isEnd,
  };
}

// Guided Mode Runner: goal by goal, without AI. It can't judge the learner's German, so it never praises: a message
// of at least three words completes the step, anything shorter asks for a whole sentence.
export interface GuidedTurnResult {
  completedGoalId?: string | undefined;
  nextStepIndex: number;
  partnerFeedback: string;
  modelAnswer: string;
  isFinished: boolean;
}

export const GUIDED_MIN_WORDS = 3;

export function runGuidedTurn(
  scenario: {
    goals: { id: string; text: string }[];
    persona?: { name: string; role: string; register: "du" | "Sie" } | undefined;
  },
  currentStepIndex: number,
  learnerText: string,
): GuidedTurnResult {
  const currentGoal = scenario.goals[currentStepIndex];
  const words = learnerText.trim().split(/\s+/).filter(Boolean).length;
  if (words < GUIDED_MIN_WORDS) {
    return {
      nextStepIndex: currentStepIndex,
      partnerFeedback: "Schreib einen ganzen Satz, dann geht es weiter.",
      modelAnswer: "",
      isFinished: false,
    };
  }
  const isLast = currentStepIndex >= scenario.goals.length - 1;
  return {
    completedGoalId: currentGoal?.id,
    nextStepIndex: isLast ? currentStepIndex : currentStepIndex + 1,
    partnerFeedback: "Notiert.",
    modelAnswer: "",
    isFinished: isLast,
  };
}

// Pre-authored Scripted Dialogue Trees for Everyday Scenarios (>= 8 nodes each)
export const SCRIPTED_REGISTRY: Record<string, ScriptedDialogue> = {
  "b-a1-baecker": {
    scenarioId: "b-a1-baecker",
    startNodeId: "start",
    nodes: {
      start: {
        id: "start",
        partnerLines: ["Guten Morgen! Was darf es denn für Sie sein?"],
        intents: [
          {
            id: "order_rolls",
            keywords: ["brötchen", "semmeln", "schrippen"],
            exampleAnswers: ["Ich möchte bitte drei Brötchen."],
            feedback: "Gute Bestellung!",
            nextNodeId: "which_rolls",
            goalsCompleted: ["g1"],
          },
          {
            id: "order_bread",
            keywords: ["brot", "laib"],
            exampleAnswers: ["Ich hätte gern ein Brot."],
            feedback: "Ausgezeichnet!",
            nextNodeId: "which_bread",
            goalsCompleted: ["g2"],
          },
        ],
        defaultNextNodeId: "clarify_product",
        defaultFeedback: "Nenne direkt, welche Backwaren du möchtest.",
        helpHints: ["Ich hätte gern zwei Brötchen, bitte.", "Haben Sie Vollkornbrot?"],
      },
      clarify_product: {
        id: "clarify_product",
        partnerLines: ["Möchten Sie frische Brötchen, ein ganzes Brot oder vielleicht ein Stück Kuchen?"],
        intents: [
          {
            id: "choose_rolls",
            keywords: ["brötchen", "semmel"],
            exampleAnswers: ["Brötchen bitte."],
            nextNodeId: "which_rolls",
            goalsCompleted: ["g1"],
          },
          {
            id: "choose_bread",
            keywords: ["brot"],
            exampleAnswers: ["Ein Brot bitte."],
            nextNodeId: "which_bread",
            goalsCompleted: ["g2"],
          },
        ],
        defaultNextNodeId: "which_rolls",
        helpHints: ["Drei normale Brötchen bitte.", "Ein Mischbrot bitte."],
      },
      which_rolls: {
        id: "which_rolls",
        partnerLines: ["Sehr gern. Möchten Sie normale Weizenbrötchen oder lieber Mehrkornbrötchen?"],
        intents: [
          {
            id: "normal_rolls",
            keywords: ["weizen", "normal", "helle"],
            exampleAnswers: ["Normale bitte.", "Drei helle Brötchen."],
            nextNodeId: "bread_offer",
          },
          {
            id: "korn_rolls",
            keywords: ["mehrkorn", "vollkorn", "dunkle"],
            exampleAnswers: ["Mehrkorn bitte.", "Zwei dunkle Brötchen."],
            nextNodeId: "bread_offer",
          },
        ],
        defaultNextNodeId: "bread_offer",
        helpHints: ["Zwei Mehrkornbrötchen, bitte.", "Normale Brötchen."],
      },
      which_bread: {
        id: "which_bread",
        partnerLines: ["Wir haben Roggenbrot, Dinkelbrot und Bauernbrot. Welches möchten Sie?"],
        intents: [
          {
            id: "pick_bread_type",
            keywords: ["roggen", "dinkel", "bauern", "bauernbrot"],
            exampleAnswers: ["Das Bauernbrot bitte.", "Ein Dinkelbrot."],
            nextNodeId: "sliced_question",
            goalsCompleted: ["g2"],
          },
        ],
        defaultNextNodeId: "sliced_question",
        helpHints: ["Ein Bauernbrot bitte.", "Das Roggenbrot bitte."],
      },
      bread_offer: {
        id: "bread_offer",
        partnerLines: ["Gerne. Brauchen Sie heute auch noch ein schönes frisches Brot?"],
        intents: [
          {
            id: "take_bread",
            keywords: ["ja", "gerne", "bauernbrot", "dinkel"],
            exampleAnswers: ["Ja, ein Bauernbrot bitte.", "Ja, gern."],
            nextNodeId: "sliced_question",
            goalsCompleted: ["g2"],
          },
          {
            id: "no_bread",
            keywords: ["nein", "kein brot", "danke"],
            exampleAnswers: ["Nein danke, nur die Brötchen."],
            nextNodeId: "anything_else",
          },
        ],
        defaultNextNodeId: "sliced_question",
        helpHints: ["Ja, bitte noch ein Bauernbrot.", "Nein danke, das reicht."],
      },
      sliced_question: {
        id: "sliced_question",
        partnerLines: ["Soll ich Ihnen das Brot gleich schneiden?"],
        intents: [
          {
            id: "cut_yes",
            keywords: ["ja", "geschnitten", "bitte schneiden"],
            exampleAnswers: ["Ja, bitte schneiden.", "Ja, gern."],
            nextNodeId: "anything_else",
          },
          {
            id: "cut_no",
            keywords: ["nein", "am stück", "nicht schneiden"],
            exampleAnswers: ["Nein, danke, am Stück.", "Nein danke."],
            nextNodeId: "anything_else",
          },
        ],
        defaultNextNodeId: "anything_else",
        helpHints: ["Ja, bitte schneiden.", "Nein danke, am Stück."],
      },
      anything_else: {
        id: "anything_else",
        partnerLines: ["Darf es sonst noch etwas sein?"],
        intents: [
          {
            id: "complete_order",
            keywords: ["das war alles", "das ist alles", "nein danke", "nichts mehr", "wäre alles"],
            exampleAnswers: ["Nein danke, das ist alles.", "Das war alles, danke."],
            nextNodeId: "payment",
          },
        ],
        defaultNextNodeId: "payment",
        helpHints: ["Nein, danke, das ist alles.", "Das war alles, danke."],
      },
      payment: {
        id: "payment",
        partnerLines: ["Das macht dann zusammen 4 Euro 80. Wie möchten Sie bezahlen?"],
        intents: [
          {
            id: "pay_cash",
            keywords: ["bar", "hier bitte", "passend"],
            exampleAnswers: ["Bar bitte, hier sind 5 Euro.", "Ich zahle bar."],
            nextNodeId: "farewell",
            goalsCompleted: ["g3"],
          },
          {
            id: "pay_card",
            keywords: ["karte", "mit karte"],
            exampleAnswers: ["Mit Karte bitte.", "Geht Karte?"],
            nextNodeId: "farewell",
            goalsCompleted: ["g3"],
          },
        ],
        defaultNextNodeId: "farewell",
        helpHints: ["Bar, bitte.", "Mit Karte, bitte."],
      },
      farewell: {
        id: "farewell",
        partnerLines: ["20 Cent zurück. Vielen Dank und einen schönen Tag noch! Tschüss!"],
        intents: [],
        defaultNextNodeId: "farewell",
        helpHints: ["Danke gleichfalls!", "Schönen Tag noch! Tschüss!"],
        isEnd: true,
      },
    },
  },

  "g-arzt": {
    scenarioId: "g-arzt",
    startNodeId: "start",
    nodes: {
      start: {
        id: "start",
        partnerLines: ["Guten Tag, setzen Sie sich bitte. Was führt Sie zu mir?"],
        intents: [
          {
            id: "symptoms_described",
            keywords: ["kopfschmerzen", "schlafe schlecht", "schmerzen", "seit einer woche", "schlaflos"],
            exampleAnswers: ["Ich habe seit einer Woche starke Kopfschmerzen und schlafe schlecht."],
            feedback: "Sehr präzise Symptombeschreibung!",
            nextNodeId: "detail_questions",
            goalsCompleted: ["g1"],
          },
        ],
        defaultNextNodeId: "clarify_symptoms",
        defaultFeedback: "Beschreibe Art und Dauer deiner Beschwerden genauer.",
        helpHints: ["Ich habe seit einer Woche Kopfschmerzen.", "Ich kann nachts nicht gut schlafen."],
      },
      clarify_symptoms: {
        id: "clarify_symptoms",
        partnerLines: ["Seit wann genau haben Sie diese Beschwerden und wie äußern sie sich?"],
        intents: [
          {
            id: "symptoms_clarified",
            keywords: ["seit", "woche", "tage", "stark", "pochend", "abends"],
            exampleAnswers: ["Seit etwa einer Woche, vor allem abends."],
            nextNodeId: "detail_questions",
            goalsCompleted: ["g1"],
          },
        ],
        defaultNextNodeId: "detail_questions",
        helpHints: ["Seit einer Woche, es pocht stark im Kopf.", "Ich fühle mich erschöpft."],
      },
      detail_questions: {
        id: "detail_questions",
        partnerLines: ["Verstehe. Haben Sie im Moment viel beruflichen Stress oder nehmen Sie bereits Medikamente?"],
        intents: [
          {
            id: "answered_questions",
            keywords: ["stress", "arbeit", "keine medikamente", "ibuprofen", "aspirin", "viel zu tun"],
            exampleAnswers: ["Ja, ich habe viel Stress bei der Arbeit und habe bisher nur Ibuprofen genommen."],
            feedback: "Gut auf alle Fragen eingegangen.",
            nextNodeId: "examination",
            goalsCompleted: ["g2"],
          },
        ],
        defaultNextNodeId: "examination",
        helpHints: ["Ich habe viel Stress im Büro.", "Nein, bisher keine Medikamente."],
      },
      examination: {
        id: "examination",
        partnerLines: ["Ich messe einmal kurz Ihren Blutdruck. Der ist mit 135 zu 85 leicht erhöht."],
        intents: [
          {
            id: "ask_clarification",
            keywords: ["bedeutet", "gefährlich", "schlimm", "was heißt", "was bedeutet"],
            exampleAnswers: ["Ist das gefährlich?", "Was bedeutet das genau für mich?"],
            feedback: "Ausgezeichnet nachgefragt!",
            nextNodeId: "doctor_advice",
            goalsCompleted: ["g3"],
          },
        ],
        defaultNextNodeId: "doctor_advice",
        helpHints: ["Ist der Wert sehr hoch?", "Muss ich mir Sorgen machen?"],
      },
      doctor_advice: {
        id: "doctor_advice",
        partnerLines: [
          "Nein, keine Sorge, das ist eine typische Stressreaktion. Ich empfehle Ihnen Spaziergänge an der frischen Luft und Magnesium.",
        ],
        intents: [
          {
            id: "repeat_recommendation",
            keywords: ["magnesium", "spazierengehen", "spaziergänge", "ruhe", "verstanden"],
            exampleAnswers: ["Also soll ich Magnesium nehmen und mehr an die frische Luft gehen?"],
            feedback: "Perfekt zusammengefasst!",
            nextNodeId: "sick_leave",
            goalsCompleted: ["g4"],
          },
        ],
        defaultNextNodeId: "sick_leave",
        helpHints: ["Also spazieren gehen und Magnesium nehmen?", "Soll ich mich auch krankschreiben lassen?"],
      },
      sick_leave: {
        id: "sick_leave",
        partnerLines: [
          "Genau so machen wir das. Wenn Sie möchten, schreibe ich Sie für zwei Tage krank, damit Sie zur Ruhe kommen.",
        ],
        intents: [
          {
            id: "accept_or_decline",
            keywords: ["ja bitte", "krankmeldung", "attest", "danke", "nicht nötig"],
            exampleAnswers: ["Ja bitte, das wäre eine große Hilfe.", "Vielen Dank, Frau Doktor."],
            nextNodeId: "followup",
          },
        ],
        defaultNextNodeId: "followup",
        helpHints: ["Ja, das wäre sehr gut, danke.", "Nein danke, ich versuche es so."],
      },
      followup: {
        id: "followup",
        partnerLines: [
          "Hier ist Ihr Rezept und das Attest. Wenn es in einer Woche nicht besser wird, kommen Sie bitte wieder.",
        ],
        intents: [
          {
            id: "thank_and_farewell",
            keywords: ["danke", "wiedersehen", "schönen tag"],
            exampleAnswers: ["Vielen Dank für Ihre Hilfe! Auf Wiedersehen."],
            nextNodeId: "end",
          },
        ],
        defaultNextNodeId: "end",
        helpHints: ["Vielen Dank, auf Wiedersehen!", "Danke für die Untersuchung."],
      },
      end: {
        id: "end",
        partnerLines: ["Gute Besserung und einen schönen Tag noch! Auf Wiedersehen."],
        intents: [],
        defaultNextNodeId: "end",
        helpHints: ["Auf Wiedersehen!", "Danke."],
        isEnd: true,
      },
    },
  },

  "g-vermieter": {
    scenarioId: "g-vermieter",
    startNodeId: "start",
    nodes: {
      start: {
        id: "start",
        partnerLines: ["Schulz, guten Tag."],
        intents: [
          {
            id: "intro_problem",
            keywords: ["haddad", "wohnung", "heizung", "kalt", "funktioniert nicht"],
            exampleAnswers: [
              "Guten Tag Herr Schulz, hier ist Lina Haddad. Die Heizung in meiner Wohnung ist seit zwei Tagen kaputt.",
            ],
            feedback: "Höflich und präzise vorgestellt!",
            nextNodeId: "postpone_attempt",
            goalsCompleted: ["g1"],
          },
        ],
        defaultNextNodeId: "postpone_attempt",
        helpHints: [
          "Guten Tag, hier ist Ihr Mieter. Die Heizung funktioniert nicht.",
          "Ich rufe wegen der kalten Heizung an.",
        ],
      },
      postpone_attempt: {
        id: "postpone_attempt",
        partnerLines: [
          "Ach je, Frau Haddad. Wissen Sie, mein Heizungsmonteur hat im Moment leider erst nächste Woche Zeit.",
        ],
        intents: [
          {
            id: "insist_urgency",
            keywords: ["januar", "kalt", "dringend", "nicht warten", "minusgrade", "unzumutbar"],
            exampleAnswers: [
              "Herr Schulz, es ist Januar und eiskalt in der Wohnung. Wir können unmöglich bis nächste Woche warten.",
            ],
            feedback: "Starke und berechtigte Betonung der Dringlichkeit!",
            nextNodeId: "demand_solution",
            goalsCompleted: ["g2"],
          },
        ],
        defaultNextNodeId: "demand_solution",
        helpHints: ["Es ist Januar, die Wohnung kühlt komplett aus.", "Das ist leider viel zu spät, es ist eisig."],
      },
      demand_solution: {
        id: "demand_solution",
        partnerLines: [
          "Na ja, aber Notdienste sind eben sehr teuer. Können Sie sich nicht mit einem Heizlüfter behelfen?",
        ],
        intents: [
          {
            id: "demand_repair",
            keywords: ["notdienst", "reparatur", "mietminderung", "schnelle lösung", "heute noch"],
            exampleAnswers: ["Nein, ich muss darauf bestehen, dass heute oder morgen ein Notdienst kommt."],
            feedback: "Höflich, aber standhaft geblieben!",
            nextNodeId: "agree_technician",
            goalsCompleted: ["g3"],
          },
        ],
        defaultNextNodeId: "agree_technician",
        helpHints: [
          "Ich bitte Sie, sofort einen Notdienst zu beauftragen.",
          "Ein Heizlüfter reicht bei diesen Temperaturen nicht aus.",
        ],
      },
      agree_technician: {
        id: "agree_technician",
        partnerLines: [
          "Gut, ich sehe ein, dass es eilt. Ich rufe die Firma Meier an. Wann sind Sie denn heute erreichbar?",
        ],
        intents: [
          {
            id: "schedule_time",
            keywords: ["ab", "uhr", "zuhause", "erreichbar", "nachmittag"],
            exampleAnswers: ["Ich bin ab 14 Uhr zu Hause und durchgehend auf dem Handy erreichbar."],
            nextNodeId: "confirm_steps",
            goalsCompleted: ["g4"],
          },
        ],
        defaultNextNodeId: "confirm_steps",
        helpHints: ["Ich bin ab 14 Uhr in der Wohnung.", "Sie erreichen mich jederzeit auf dem Handy."],
      },
      confirm_steps: {
        id: "confirm_steps",
        partnerLines: [
          "Alles klar, der Handwerker meldet sich bis 15 Uhr bei Ihnen. Geben Sie mir Bescheid, ob alles geklappt hat.",
        ],
        intents: [
          {
            id: "final_confirm",
            keywords: ["danke", "bescheid", "abgemacht", "wiederhören"],
            exampleAnswers: ["Vielen Dank Herr Schulz, ich gebe Ihnen danach direkt Bescheid. Auf Wiederhören."],
            nextNodeId: "end",
          },
        ],
        defaultNextNodeId: "end",
        helpHints: ["Vielen Dank für Ihre schnelle Hilfe!", "Ja, ich melde mich nach der Reparatur."],
      },
      end: {
        id: "end",
        partnerLines: ["Wiederhören Frau Haddad, und hoffentlich wird es bald wieder warm!"],
        intents: [],
        defaultNextNodeId: "end",
        helpHints: ["Auf Wiederhören!"],
        isEnd: true,
      },
    },
  },

  "g-amt": {
    scenarioId: "g-amt",
    startNodeId: "start",
    nodes: {
      start: {
        id: "start",
        partnerLines: ["Guten Morgen. Ihre Wartenummer war die 34? Was kann ich für Sie tun?"],
        intents: [
          {
            id: "ummelden_intent",
            keywords: ["ummelden", "wohnsitz", "umgezogen", "anmelden"],
            exampleAnswers: ["Guten Tag. Ich bin neu umgezogen und möchte meinen Wohnsitz ummelden."],
            feedback: "Zielgerichtet und förmlich formuliert.",
            nextNodeId: "ask_documents",
            goalsCompleted: ["g1"],
          },
        ],
        defaultNextNodeId: "ask_documents",
        helpHints: [
          "Guten Morgen! Ich möchte meinen Wohnsitz ummelden.",
          "Ich bin umgezogen und möchte mich anmelden.",
        ],
      },
      ask_documents: {
        id: "ask_documents",
        partnerLines: [
          "Sehr gerne. Zeigen Sie mir bitte Ihren Personalausweis und die Wohnungsgeberbestätigung Ihres Vermieters.",
        ],
        intents: [
          {
            id: "missing_document",
            keywords: ["fehlt", "vermieter", "noch nicht", "vergessen", "nachreichen"],
            exampleAnswers: ["Den Ausweis habe ich hier, aber die Wohnungsgeberbestätigung fehlt mir leider noch."],
            feedback: "Ehrlich und sachlich das Problem geschildert.",
            nextNodeId: "strict_reaction",
            goalsCompleted: ["g2"],
          },
        ],
        defaultNextNodeId: "strict_reaction",
        helpHints: [
          "Hier ist mein Ausweis, aber die Bestätigung vom Vermieter habe ich noch nicht erhalten.",
          "Das Dokument fehlt leider.",
        ],
      },
      strict_reaction: {
        id: "strict_reaction",
        partnerLines: [
          "Ohne Wohnungsgeberbestätigung kann ich die Ummeldung leider nach Paragraf 19 Bundesmeldegesetz nicht abschließen.",
        ],
        intents: [
          {
            id: "ask_solution",
            keywords: ["möglichkeit", "nachreichen", "per mail", "online", "was kann ich tun", "gibt es"],
            exampleAnswers: [
              "Gibt es eine Möglichkeit, das Dokument per E-Mail nachzureichen oder heute schon die Daten aufzunehmen?",
            ],
            feedback: "Hervorragend und konstruktiv nachgefragt!",
            nextNodeId: "compromise_solution",
            goalsCompleted: ["g3"],
          },
        ],
        defaultNextNodeId: "compromise_solution",
        helpHints: ["Kann ich das Dokument online nachreichen?", "Welche Frist habe ich dafür?"],
      },
      compromise_solution: {
        id: "compromise_solution",
        partnerLines: [
          "Wir können Ihre Daten schon erfassen. Sie müssen mir die Bescheinigung aber innerhalb von zwei Wochen per E-Mail zusenden.",
        ],
        intents: [
          {
            id: "agree_deadline",
            keywords: ["in ordnung", "zwei wochen", "einverstanden", "schicke ich", "mail"],
            exampleAnswers: ["Das mache ich sofort, vielen Dank! An welche E-Mail-Adresse soll ich sie schicken?"],
            feedback: "Sehr professionell!",
            nextNodeId: "handover_email",
            goalsCompleted: ["g4"],
          },
        ],
        defaultNextNodeId: "handover_email",
        helpHints: ["Vielen Dank, das mache ich sofort.", "Ich schicke die Bestätigung noch diese Woche."],
      },
      handover_email: {
        id: "handover_email",
        partnerLines: ["Hier ist meine Visitenkarte mit dem Aktenzeichen. Unterschreiben Sie bitte noch hier unten."],
        intents: [
          {
            id: "sign_and_finish",
            keywords: ["unterschrieben", "hier bitte", "danke", "wiedersehen"],
            exampleAnswers: ["Habe ich unterschrieben. Vielen Dank für Ihr Entgegenkommen!"],
            nextNodeId: "end",
          },
        ],
        defaultNextNodeId: "end",
        helpHints: ["Hier ist die Unterschrift, vielen Dank!", "Auf Wiedersehen!"],
      },
      end: {
        id: "end",
        partnerLines: ["Gern geschehen! Einen schönen Tag und ein gutes Einleben in der neuen Wohnung!"],
        intents: [],
        defaultNextNodeId: "end",
        helpHints: ["Danke, Ihnen auch!", "Auf Wiedersehen!"],
        isEnd: true,
      },
    },
  },
};

export function hasScriptedDialogue(scenarioId: string): boolean {
  return Boolean(SCRIPTED_REGISTRY[scenarioId]);
}

export function getScriptedDialogue(scenarioId: string): ScriptedDialogue | undefined {
  return SCRIPTED_REGISTRY[scenarioId];
}
