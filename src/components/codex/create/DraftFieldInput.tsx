import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/Input";
import { DraftReferenceField } from "./DraftReferenceField";
import type { CodexEntity } from "@/types/codex";
import type { CodexDraftField } from "@/types/codexDraft";
import styles from "./createSheet.module.css";

interface Props {
  field: CodexDraftField;
  entities: CodexEntity[];
  error?: string;
  shouldFocus?: boolean;
  onFocused?: () => void;
  disabled: boolean;
  onChange: (patch: Partial<CodexDraftField>) => void;
}

export function DraftFieldInput({ field, entities, error, shouldFocus, onFocused, disabled, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!shouldFocus) return;
    (areaRef.current ?? inputRef.current)?.focus();
    onFocused?.();
  }, [shouldFocus, onFocused]);

  if (field.field_type === "reference") {
    return <DraftReferenceField field={field} entities={entities} error={error} disabled={disabled} onChange={onChange} />;
  }
  if (field.field_type === "long_text" || field.field_type === "document") {
    const val = field.field_type === "document"
      ? (field.document_html ?? "")
      : (typeof field.value === "string" ? field.value : "");
    return (
      <label className={`flex flex-col gap-1.5 text-xs font-bold text-foreground ${styles.fullSpan}`}>
        {field.label}
        <textarea ref={areaRef} rows={field.field_type === "document" ? 5 : 3} value={val} disabled={disabled}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(field.field_type === "document" ? { document_html: e.target.value } : { value: e.target.value })}
          className="w-full resize-y rounded-lg border border-control-border bg-background p-3 text-sm font-normal text-foreground" />
        {error && <span role="alert" className="text-xs font-medium text-danger">{error}</span>}
      </label>
    );
  }
  if (field.field_type === "scale") {
    const num = typeof field.value === "number" ? field.value : 0;
    return (
      <Input ref={inputRef} label={`${field.label} (0 a 100)`} type="number" min={0} max={100} value={String(num)}
        disabled={disabled} error={error}
        onChange={(e) => onChange({ value: e.target.value === "" ? 0 : Number(e.target.value) })} />
    );
  }
  if (field.field_type === "tags") {
    const tags = Array.isArray(field.value) ? field.value.filter((v): v is string => typeof v === "string") : [];
    return (
      <Input ref={inputRef} label={field.label} hint="Separe as tags por vírgulas." value={tags.join(", ")}
        disabled={disabled} error={error}
        onChange={(e) => onChange({ value: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
    );
  }
  return (
    <Input ref={inputRef} label={field.label} value={typeof field.value === "string" ? field.value : ""}
      disabled={disabled} error={error} maxLength={1000} onChange={(e) => onChange({ value: e.target.value })} />
  );
}
