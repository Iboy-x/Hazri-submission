import type { FormField, FormSchema } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type FormValues = Record<string, string | string[]>;

interface FormRendererProps {
  schema: FormSchema;
  values: FormValues;
  onChange: (id: string, value: string | string[]) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
  /** Preview mode disables inputs and hides validation. */
  preview?: boolean;
}

export function FormRenderer({
  schema,
  values,
  onChange,
  errors = {},
  disabled,
  preview,
}: FormRendererProps) {
  return (
    <div className="space-y-5">
      {schema.fields.map((field) => (
        <FieldControl
          key={field.id}
          field={field}
          value={values[field.id]}
          onChange={(v) => onChange(field.id, v)}
          error={errors[field.id]}
          disabled={disabled || preview}
        />
      ))}
    </div>
  );
}

function FieldControl({
  field,
  value,
  onChange,
  error,
  disabled,
}: {
  field: FormField;
  value: string | string[] | undefined;
  onChange: (v: string | string[]) => void;
  error?: string;
  disabled?: boolean;
}) {
  const strValue = typeof value === "string" ? value : "";
  const arrValue = Array.isArray(value) ? value : [];

  const labelEl = (
    <Label htmlFor={field.id} className="flex items-center gap-1">
      {field.label}
      {field.required && <span className="text-destructive">*</span>}
    </Label>
  );

  return (
    <div className="space-y-1.5">
      {field.type !== "checkbox" && labelEl}
      {field.description && field.type !== "checkbox" && (
        <p className="text-xs text-muted-foreground">{field.description}</p>
      )}

      {(field.type === "short_text" ||
        field.type === "email" ||
        field.type === "phone" ||
        field.type === "number") && (
        <Input
          id={field.id}
          type={
            field.type === "email"
              ? "email"
              : field.type === "number"
              ? "number"
              : field.type === "phone"
              ? "tel"
              : "text"
          }
          value={strValue}
          disabled={disabled}
          placeholder={placeholderFor(field)}
          onChange={(e) => onChange(e.target.value)}
          className={cn(error && "border-destructive focus-visible:ring-destructive")}
        />
      )}

      {field.type === "long_text" && (
        <Textarea
          id={field.id}
          value={strValue}
          disabled={disabled}
          placeholder={placeholderFor(field)}
          onChange={(e) => onChange(e.target.value)}
          className={cn(error && "border-destructive focus-visible:ring-destructive")}
        />
      )}

      {field.type === "dropdown" && (
        <Select value={strValue} onValueChange={onChange} disabled={disabled}>
          <SelectTrigger
            id={field.id}
            className={cn(error && "border-destructive")}
          >
            <SelectValue placeholder="Select an option" />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {field.type === "single_choice" && (
        <div className="grid gap-2">
          {(field.options ?? []).map((opt) => {
            const selected = strValue === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={disabled}
                onClick={() => onChange(opt)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-sm transition-colors",
                  selected
                    ? "border-primary bg-accent text-foreground"
                    : "border-border hover:bg-muted",
                  disabled && "cursor-default"
                )}
              >
                <span
                  className={cn(
                    "flex h-4 w-4 items-center justify-center rounded-full border-2",
                    selected ? "border-primary" : "border-muted-foreground/40"
                  )}
                >
                  {selected && <span className="h-2 w-2 rounded-full bg-primary" />}
                </span>
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {field.type === "multiple_choice" && (
        <div className="grid gap-2">
          {(field.options ?? []).map((opt) => {
            const selected = arrValue.includes(opt);
            return (
              <label
                key={opt}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors",
                  selected ? "border-primary bg-accent" : "border-border hover:bg-muted",
                  disabled && "cursor-default"
                )}
              >
                <Checkbox
                  checked={selected}
                  disabled={disabled}
                  onCheckedChange={(c) => {
                    const next = c
                      ? [...arrValue, opt]
                      : arrValue.filter((v) => v !== opt);
                    onChange(next);
                  }}
                />
                {opt}
              </label>
            );
          })}
        </div>
      )}

      {field.type === "checkbox" && (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <Checkbox
            id={field.id}
            checked={strValue === "yes"}
            disabled={disabled}
            onCheckedChange={(c) => onChange(c ? "yes" : "")}
            className="mt-0.5"
          />
          <span>
            {field.label}
            {field.required && <span className="text-destructive"> *</span>}
            {field.description && (
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {field.description}
              </span>
            )}
          </span>
        </label>
      )}

      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

function placeholderFor(field: FormField): string {
  switch (field.id) {
    case "name":
      return "e.g. Ayesha Khan";
    case "email":
      return "you@university.edu.pk";
    case "phone":
      return "+92 3XX XXXXXXX";
    default:
      if (field.type === "email") return "you@example.com";
      if (field.type === "phone") return "+92 3XX XXXXXXX";
      if (field.type === "number") return "0";
      return "Your answer";
  }
}

// --- Validation shared by the registration flow -----------------------------

export function validateForm(
  schema: FormSchema,
  values: FormValues
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of schema.fields) {
    const v = values[field.id];
    const isEmpty =
      v == null ||
      (typeof v === "string" && v.trim() === "") ||
      (Array.isArray(v) && v.length === 0);

    if (field.required && isEmpty) {
      errors[field.id] =
        field.type === "checkbox"
          ? "This must be checked."
          : "This field is required.";
      continue;
    }
    if (!isEmpty && (field.type === "email" || field.id === "email")) {
      const email = String(v).trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors[field.id] = "Enter a valid email address.";
      }
    }
    if (!isEmpty && field.type === "phone") {
      const phone = String(v).replace(/[\s-]/g, "");
      if (!/^\+?\d{7,15}$/.test(phone)) {
        errors[field.id] = "Enter a valid phone number.";
      }
    }
  }
  return errors;
}
