export function AdminToggle({
  checked,
  onChange,
  label,
  description,
  onLabel = "On",
  offLabel = "Off",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  onLabel?: string;
  offLabel?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-zinc-950">{label}</p>
          {description ? <p className="mt-1 text-xs text-zinc-500">{description}</p> : null}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => onChange(!checked)}
          className={`relative h-8 w-14 shrink-0 rounded-full transition soft-press ${
            checked ? "bg-[#c9fa49]" : "bg-zinc-300"
          }`}
        >
          <span
            className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white shadow transition ${
              checked ? "translate-x-6" : "translate-x-0"
            }`}
          />
          <span className="sr-only">{checked ? onLabel : offLabel}</span>
        </button>
      </div>
      <p className="mt-2 text-xs font-semibold text-zinc-600">{checked ? onLabel : offLabel}</p>
    </div>
  );
}
