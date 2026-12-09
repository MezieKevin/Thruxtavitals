export function FieldCharCount({
  value,
  max,
}: {
  value: string;
  max: number;
}) {
  const length = value.length;
  const near = length >= Math.floor(max * 0.9);
  return (
    <span
      className={`mt-1 block text-right text-[11px] font-medium tabular-nums ${
        near ? "text-amber-700" : "text-zinc-400"
      }`}
    >
      {length}/{max}
    </span>
  );
}
