import { CircleAlert, Search, X } from "lucide-react";
import { type ReactNode, type Ref, useId, useState } from "react";
import {
  SearchField as AriaSearchField,
  type SearchFieldProps as AriaSearchFieldProps,
  TextArea as AriaTextArea,
  TextField as AriaTextField,
  type TextFieldProps as AriaTextFieldProps,
  Button,
  FieldError,
  Input,
  Label,
  Text,
  type ValidationResult,
} from "react-aria-components";
import { cx } from "../lib/cx.js";
import { countWords } from "../lib/text.js";
import { uiStrings } from "../strings.js";

/** Input chrome shared by every text field: a 3:1 border that turns into the focus colour with a ring. */
export const fieldClass =
  "w-full min-w-0 rounded-md border-2 border-line-strong bg-surface px-3 text-ink outline-none " +
  "transition-[border-color,box-shadow] duration-fast placeholder:text-ink-3 " +
  "data-hovered:border-ink-2 data-focused:border-focus data-focused:ring-1 data-focused:ring-focus " +
  "data-invalid:border-bad data-disabled:opacity-40";

interface FieldTextProps {
  /** Visible label; without it pass `aria-label`. */
  label?: ReactNode;
  description?: ReactNode;
  errorMessage?: string | ((validation: ValidationResult) => string);
  placeholder?: string;
  /** `answer` is for a German answer in an exercise: serif and larger. */
  variant?: "default" | "answer";
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <Label className="font-semibold text-sm">{children}</Label>;
}

function FieldErrorText({ errorMessage }: { errorMessage: FieldTextProps["errorMessage"] | undefined }) {
  return (
    <FieldError className="flex items-start gap-1.5 text-bad text-sm">
      {(validation) => (
        <>
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {typeof errorMessage === "function"
            ? errorMessage(validation)
            : (errorMessage ?? validation.validationErrors.join(" "))}
        </>
      )}
    </FieldError>
  );
}

export interface TextFieldProps extends Omit<AriaTextFieldProps, "children" | "className">, FieldTextProps {
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}

/** A single-line text input with label, description and validation message. */
export function TextField({
  label,
  description,
  errorMessage,
  placeholder,
  variant = "default",
  inputRef,
  className,
  ...props
}: TextFieldProps) {
  return (
    <AriaTextField {...props} className={cx("flex flex-col gap-1.5", className)}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <Input
        {...(inputRef ? { ref: inputRef } : {})}
        {...(placeholder ? { placeholder } : {})}
        className={cx(fieldClass, variant === "answer" ? "min-h-[3.25rem] font-serif text-lg" : "min-h-12 text-base")}
      />
      {description && (
        <Text slot="description" className="text-ink-2 text-sm">
          {description}
        </Text>
      )}
      <FieldErrorText errorMessage={errorMessage} />
    </AriaTextField>
  );
}

export interface TextAreaProps extends Omit<AriaTextFieldProps, "children" | "className">, FieldTextProps {
  rows?: number;
  /** Word targets for writing tasks; the counter shows how far the learner is. */
  minWords?: number;
  maxWords?: number;
  showWordCount?: boolean;
  textAreaRef?: Ref<HTMLTextAreaElement>;
  className?: string;
}

/** Multi-line text with a live word counter (described to screen readers, not announced on every key). */
export function TextArea({
  label,
  description,
  errorMessage,
  placeholder,
  variant = "default",
  rows = 5,
  minWords,
  maxWords,
  showWordCount = true,
  textAreaRef,
  className,
  onChange,
  ...props
}: TextAreaProps) {
  const [inner, setInner] = useState(props.defaultValue ?? "");
  const text = props.value ?? inner;
  const words = countWords(text);
  const counterId = useId();
  const over = maxWords !== undefined && words > maxWords;
  const enough = minWords !== undefined && words >= minWords && !over;

  const parts: string[] = [uiStrings.words(words)];
  if (over) parts.push(uiStrings.wordsTooMany(words - (maxWords ?? 0)));
  else if (minWords !== undefined && words < minWords) parts.push(uiStrings.wordsMissing(minWords - words));
  const target = [
    minWords !== undefined ? uiStrings.wordsMin(minWords) : null,
    maxWords !== undefined ? uiStrings.wordsMax(maxWords) : null,
  ].filter(Boolean);

  return (
    <AriaTextField
      {...props}
      {...(showWordCount
        ? { "aria-describedby": [props["aria-describedby"], counterId].filter(Boolean).join(" ") }
        : {})}
      onChange={(value) => {
        setInner(value);
        onChange?.(value);
      }}
      className={cx("flex flex-col gap-1.5", className)}
    >
      {label && <FieldLabel>{label}</FieldLabel>}
      {description && (
        <Text slot="description" className="text-ink-2 text-sm">
          {description}
        </Text>
      )}
      <AriaTextArea
        rows={rows}
        {...(textAreaRef ? { ref: textAreaRef } : {})}
        {...(placeholder ? { placeholder } : {})}
        className={cx(
          fieldClass,
          "resize-y py-2.5 [field-sizing:content]",
          variant === "answer" ? "font-serif text-lg leading-normal" : "text-base",
        )}
        style={{ minHeight: `calc(${rows} * 1.55em + 1.5rem)` }}
      />
      {showWordCount && (
        <p
          id={counterId}
          className={cx(
            "flex flex-wrap justify-between gap-x-3 text-sm",
            over ? "text-bad" : enough ? "text-ok" : "text-ink-2",
          )}
        >
          <span>{parts.join(" · ")}</span>
          {target.length > 0 && <span className="text-ink-2">{target.join(", ")}</span>}
        </p>
      )}
      <FieldErrorText errorMessage={errorMessage} />
    </AriaTextField>
  );
}

export interface SearchFieldProps extends Omit<AriaSearchFieldProps, "children" | "className"> {
  /** Visible label; without it pass `aria-label`. */
  label?: ReactNode;
  placeholder?: string;
  clearLabel?: string;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
}

/** Search input: Escape clears it, Enter submits (onSubmit), a clear button appears once there is text. */
export function SearchField({
  label,
  placeholder = uiStrings.search,
  clearLabel = uiStrings.clearSearch,
  inputRef,
  className,
  ...props
}: SearchFieldProps) {
  return (
    <AriaSearchField {...props} className={cx("group flex flex-col gap-1.5", className)}>
      {label && <FieldLabel>{label}</FieldLabel>}
      <div className="relative flex items-center">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 size-5 text-ink-2" />
        <Input
          {...(inputRef ? { ref: inputRef } : {})}
          placeholder={placeholder}
          className={cx(fieldClass, "min-h-12 pr-12 pl-10 text-base [&::-webkit-search-cancel-button]:hidden")}
        />
        <Button
          aria-label={clearLabel}
          className="absolute right-0.5 grid size-11 place-items-center rounded-full text-ink-2 transition-colors duration-fast data-hovered:text-ink group-data-empty:hidden"
        >
          <X aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </AriaSearchField>
  );
}
