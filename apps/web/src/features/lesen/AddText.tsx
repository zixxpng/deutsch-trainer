// Bringing a text into Meine Texte: paste it (a sheet with title and text) or import a Markdown or text file. Obsidian
// highlights and notes come along (parseStudyNote). Texts stay on the device: in the learner's settings and backups.

import { Button, Sheet, TextArea, TextField, showToast } from "@dt/ui";
import { useNavigate } from "@tanstack/react-router";
import { ClipboardPaste, FileUp } from "lucide-react";
import { useState } from "react";
import { FileTrigger } from "react-aria-components";
import { addUserText } from "./data/library.js";
import { MAX_MARKDOWN, titleFor } from "./data/own.js";
import { t } from "./strings.js";

const ACCEPT = [".md", ".markdown", ".txt", "text/markdown", "text/plain"];

export function PasteTextButton() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const save = async (close: () => void) => {
    const name = title.trim() || titleFor(text);
    const id = text.length > MAX_MARKDOWN ? null : await addUserText({ title: name, markdown: text, kind: "pasted" });
    if (!id) {
      setError(text.length > MAX_MARKDOWN ? t.importTooLarge : t.importFailed);
      return;
    }
    close();
    setTitle("");
    setText("");
    showToast({ title: t.imported(name), tone: "ok" });
    void navigate({ to: "/lesen/$articleId", params: { articleId: id } });
  };

  return (
    <>
      <Button variant="secondary" onPress={() => setOpen(true)}>
        <ClipboardPaste aria-hidden="true" />
        {t.addText}
      </Button>
      <Sheet
        isOpen={open}
        onOpenChange={(o) => {
          setOpen(o);
          setError(null);
        }}
        title={t.pasteTitle}
        description={t.pasteLead}
        actions={({ close }) => (
          <>
            <Button variant="ghost" onPress={close}>
              {t.cancel}
            </Button>
            <Button isDisabled={!text.trim()} onPress={() => void save(close)}>
              {t.pasteSave}
            </Button>
          </>
        )}
      >
        <div className="flex flex-col gap-4">
          <TextField
            label={t.pasteTitleLabel}
            placeholder={t.pasteTitlePlaceholder}
            value={title}
            onChange={setTitle}
          />
          <TextArea
            label={t.pasteLabel}
            value={text}
            onChange={(v) => {
              setText(v);
              setError(null);
            }}
            rows={10}
            lang="de"
            {...(error ? { errorMessage: error, isInvalid: true } : {})}
          />
        </div>
      </Sheet>
    </>
  );
}

export function ImportTextButton() {
  const navigate = useNavigate();
  const onSelect = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (file.size > MAX_MARKDOWN * 4) {
      showToast({ title: t.importTooLarge, tone: "bad" });
      return;
    }
    const markdown = await file.text();
    const title =
      file.name
        .normalize("NFC")
        .replace(/\.(md|markdown|txt)$/i, "")
        .trim() || titleFor(markdown);
    const id = markdown.length > MAX_MARKDOWN ? null : await addUserText({ title, markdown, kind: "imported" });
    if (!id) {
      showToast({ title: markdown.length > MAX_MARKDOWN ? t.importTooLarge : t.importFailed, tone: "bad" });
      return;
    }
    showToast({ title: t.imported(title), tone: "ok" });
    void navigate({ to: "/lesen/$articleId", params: { articleId: id } });
  };
  return (
    <FileTrigger acceptedFileTypes={ACCEPT} onSelect={(f) => void onSelect(f)}>
      <Button variant="secondary">
        <FileUp aria-hidden="true" />
        {t.importText}
      </Button>
    </FileTrigger>
  );
}
