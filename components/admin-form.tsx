import { FIELDS, SLUG_FIELD, listToText, type Field } from "@/lib/fields";
import type { Kind } from "@/lib/store";
import { saveEntryAction } from "@/app/admin/actions";

function Input({ field, value }: { field: Field; value: unknown }) {
  const common =
    "w-full rounded-lg border border-line bg-panel-2 px-3 py-2 text-[13px] text-fg outline-none transition focus:border-brand/50";

  if (field.type === "textarea") {
    return (
      <textarea
        name={field.name}
        defaultValue={String(value ?? "")}
        rows={4}
        placeholder={field.placeholder}
        className={common}
      />
    );
  }
  if (field.type === "select") {
    return (
      <select name={field.name} defaultValue={String(value ?? "")} className={common}>
        {field.options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }
  if (field.type === "list") {
    const lines = listToText(value).split("\n").length;
    return (
      <textarea
        name={field.name}
        defaultValue={listToText(value)}
        rows={Math.min(10, Math.max(3, lines + 1))}
        placeholder={field.placeholder ?? "每行一条"}
        className={common}
      />
    );
  }
  return (
    <input
      name={field.name}
      type={field.type === "number" ? "number" : "text"}
      defaultValue={value === null || value === undefined ? "" : String(value)}
      placeholder={field.placeholder}
      className={common}
    />
  );
}

export function AdminForm({
  kind,
  payload,
  mode,
}: {
  kind: Kind;
  payload: Record<string, unknown>;
  mode: "edit" | "new";
}) {
  return (
    <form action={saveEntryAction} className="space-y-4">
      <input type="hidden" name="kind" value={kind} />
      {mode === "edit" && (
        <input type="hidden" name="originalSlug" value={String(payload[SLUG_FIELD[kind]] ?? "")} />
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {FIELDS[kind].map((field) => (
          <div key={field.name} className={field.wide ? "md:col-span-2" : ""}>
            <label className="mb-1.5 flex items-baseline gap-2 text-[12px] text-muted">
              <span className="font-mono text-fg/80">{field.name}</span>
              {field.label !== field.name && <span className="text-dim">{field.label}</span>}
              {field.required && <span className="text-brand/70">*</span>}
            </label>
            <Input field={field} value={payload[field.name]} />
            {field.help && <p className="mt-1 text-[11px] text-dim">{field.help}</p>}
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          name="intent"
          value="save"
          className="rounded-lg border border-brand/40 bg-brand/15 px-4 py-2 text-[13px] text-brand transition hover:bg-brand/25"
        >
          保存
        </button>
        <a
          href={`/admin/${kind}`}
          className="rounded-lg border border-line bg-panel px-4 py-2 text-[13px] text-muted transition hover:text-fg"
        >
          取消
        </a>
        {mode === "edit" && (
          <span className="ml-auto text-[11.5px] text-dim">
            保存后前台会立刻用新数据重新渲染
          </span>
        )}
      </div>
    </form>
  );
}
