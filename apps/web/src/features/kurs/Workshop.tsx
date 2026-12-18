import { TextArea } from "@dt/ui";
import { t } from "./strings.js";
import { workshops } from "./workshops.js";

export function Workshop({ chapter }: { chapter: string }) {
  const lesson = workshops[chapter];
  if (!lesson) return null;
  return (
    <details className="rounded-lg bg-surface p-5 shadow-card">
      <summary className="min-h-touch cursor-pointer font-semibold">
        {t.workshop} · {lesson.title}
      </summary>
      <div className="flex max-w-reader flex-col gap-5 pt-3">
        <p className="rounded-md bg-kurs-soft p-4">{lesson.focus}</p>
        <article className="type-reading flex flex-col gap-4" lang="de">
          {lesson.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </article>
        <p className="text-sm text-ink-2">{t.drafts}</p>
        {lesson.tasks.map(([question, model, reason], index) => (
          <div key={question} className="flex flex-col gap-3">
            {index === 0 && <h3 className="type-subheading">{t.comprehension}</h3>}
            {index === 3 && (
              <div className="flex flex-col gap-3 rounded-md bg-kurs-soft p-4">
                <h3 className="type-subheading">{t.applyRule}</h3>
                <p>{lesson.rule}</p>
                <p className="font-serif">{lesson.example}</p>
              </div>
            )}
            {index === 5 && <h3 className="type-subheading">{t.transfer}</h3>}
            <TextArea label={`${index + 1}. ${question}`} rows={index === 5 ? 5 : 2} showWordCount={index === 5} />
            <details className="rounded-md bg-surface-2 px-4">
              <summary className="min-h-touch cursor-pointer py-3 font-semibold text-sm">{t.model(index + 1)}</summary>
              <p className="font-serif">{model}</p>
              <p className="py-3 text-sm">{reason}</p>
            </details>
          </div>
        ))}
      </div>
    </details>
  );
}
