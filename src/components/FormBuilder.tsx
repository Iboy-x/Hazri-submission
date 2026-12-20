import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  GripVertical,
  Lock,
  X,
} from "lucide-react";
import type { FormField, FormFieldType, FormSchema } from "@/lib/types";
import { uuid } from "@/lib/ids";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TYPE_LABELS: Record<FormFieldType, string> = {
  short_text: "Short Text",
  long_text: "Long Text",
  email: "Email",
  phone: "Phone",
  dropdown: "Dropdown",
  single_choice: "Single Choice",
  multiple_choice: "Multiple Choice",
  checkbox: "Checkbox",
  number: "Number",
};

const NEEDS_OPTIONS: FormFieldType[] = [
  "dropdown",
  "single_choice",
  "multiple_choice",
];

export function defaultFormSchema(): FormSchema {
  return {
    fields: [
      { id: "name", type: "short_text", label: "Full Name", required: true, system: true },
      { id: "email", type: "email", label: "Email Address", required: true, system: true },
      { id: "phone", type: "phone", label: "Phone Number", required: true, system: true },
    ],
  };
}

export function FormBuilder({
  schema,
  onChange,
}: {
  schema: FormSchema;
  onChange: (s: FormSchema) => void;
}) {
  const fields = schema.fields;
  const customFields = fields.filter((f) => !f.system);

  const update = (next: FormField[]) => onChange({ fields: next });

  const addField = () => {
    const field: FormField = {
      id: uuid(),
      type: "short_text",
      label: "Untitled question",
      required: false,
    };
    update([...fields, field]);
  };

  const patchField = (id: string, patch: Partial<FormField>) => {
    update(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const removeField = (id: string) => {
    update(fields.filter((f) => f.id !== id));
  };

  const move = (id: string, dir: -1 | 1) => {
    const customOnly = fields.filter((f) => !f.system);
    const idx = customOnly.findIndex((f) => f.id === id);
    const target = idx + dir;
    if (target < 0 || target >= customOnly.length) return;
    [customOnly[idx], customOnly[target]] = [customOnly[target], customOnly[idx]];
    update([...fields.filter((f) => f.system), ...customOnly]);
  };

  return (
    <div className="space-y-4">
      {/* System fields */}
      <div className="rounded-xl border border-border bg-muted/30 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Lock className="h-3.5 w-3.5" />
          Default fields — always collected
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {fields
            .filter((f) => f.system)
            .map((f) => (
              <div
                key={f.id}
                className="rounded-lg border border-border bg-card px-3 py-2.5"
              >
                <p className="text-sm font-medium">{f.label}</p>
                <p className="text-xs text-muted-foreground">
                  {TYPE_LABELS[f.type]} · Required
                </p>
              </div>
            ))}
        </div>
      </div>

      {/* Custom fields */}
      {customFields.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">
            Add custom questions to collect exactly what you need.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {customFields.map((field, i) => (
            <FieldEditor
              key={field.id}
              field={field}
              index={i}
              total={customFields.length}
              onPatch={(patch) => patchField(field.id, patch)}
              onRemove={() => removeField(field.id)}
              onMove={(dir) => move(field.id, dir)}
            />
          ))}
        </div>
      )}

      <Button variant="outline" onClick={addField} className="w-full">
        <Plus className="h-4 w-4" />
        Add question
      </Button>
    </div>
  );
}

function FieldEditor({
  field,
  index,
  total,
  onPatch,
  onRemove,
  onMove,
}: {
  field: FormField;
  index: number;
  total: number;
  onPatch: (patch: Partial<FormField>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const needsOptions = NEEDS_OPTIONS.includes(field.type);
  const options = field.options ?? [];

  const setOption = (i: number, value: string) => {
    const next = [...options];
    next[i] = value;
    onPatch({ options: next });
  };
  const addOption = () => onPatch({ options: [...options, `Option ${options.length + 1}`] });
  const removeOption = (i: number) =>
    onPatch({ options: options.filter((_, idx) => idx !== i) });

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-card">
      <div className="flex items-start gap-3">
        <div className="mt-1.5 flex flex-col items-center gap-1 text-muted-foreground">
          <GripVertical className="h-4 w-4" />
        </div>
        <div className="flex-1 space-y-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
            <div className="space-y-1.5">
              <Label>Question</Label>
              <Input
                value={field.label}
                onChange={(e) => onPatch({ label: e.target.value })}
                placeholder="e.g. Which university are you from?"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select
                value={field.type}
                onValueChange={(v) => {
                  const type = v as FormFieldType;
                  onPatch({
                    type,
                    options: NEEDS_OPTIONS.includes(type)
                      ? field.options ?? ["Option 1", "Option 2"]
                      : undefined,
                  });
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(TYPE_LABELS) as FormFieldType[]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Description (optional)</Label>
            <Input
              value={field.description ?? ""}
              onChange={(e) => onPatch({ description: e.target.value })}
              placeholder="Helper text shown under the question"
            />
          </div>

          {needsOptions && (
            <div className="space-y-2">
              <Label>Options</Label>
              {options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Input
                    value={opt}
                    onChange={(e) => setOption(i, e.target.value)}
                    placeholder={`Option ${i + 1}`}
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeOption(i)}
                    disabled={options.length <= 1}
                    aria-label="Remove option"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button variant="ghost" size="sm" onClick={addOption}>
                <Plus className="h-4 w-4" />
                Add option
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-border pt-3">
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={field.required}
                onCheckedChange={(c) => onPatch({ required: c })}
              />
              Required
            </label>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onMove(-1)}
                disabled={index === 0}
                aria-label="Move up"
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onMove(1)}
                disabled={index === total - 1}
                aria-label="Move down"
              >
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onRemove}
                className="text-destructive hover:bg-destructive/10"
                aria-label="Delete question"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
