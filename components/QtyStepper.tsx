"use client";

type QtyStepperProps = {
  value: number;
  min?: number;
  max: number;
  disabled?: boolean;
  onChange: (next: number) => void;
  /** Fired when − is pressed at min qty (e.g. confirm remove). */
  onRemoveRequest?: () => void;
  /** Fired when + is pressed at max stock. */
  onStockLimit?: (max: number) => void;
  className?: string;
};

/** Compact − / qty / + control for cart and checkout. */
export function QtyStepper({
  value,
  min = 1,
  max,
  disabled = false,
  onChange,
  onRemoveRequest,
  onStockLimit,
  className = "",
}: QtyStepperProps) {
  const lo = Math.max(1, min);
  const hi = Math.max(lo, max);
  const atMin = value <= lo;
  const atMax = value >= hi;

  return (
    <div
      className={`inline-flex items-center overflow-hidden rounded-lg border border-black/20 bg-white ${className}`}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={disabled || (atMin && !onRemoveRequest)}
        onClick={() => {
          if (disabled) return;
          if (atMin) {
            onRemoveRequest?.();
            return;
          }
          onChange(Math.max(lo, value - 1));
        }}
        className="flex h-9 w-9 items-center justify-center text-lg font-semibold text-black transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
      >
        −
      </button>
      <span className="min-w-10 px-1 text-center text-sm font-semibold tabular-nums text-black">
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || (atMax && !onStockLimit)}
        onClick={() => {
          if (disabled) return;
          if (atMax) {
            onStockLimit?.(hi);
            return;
          }
          onChange(Math.min(hi, value + 1));
        }}
        className="flex h-9 w-9 items-center justify-center text-lg font-semibold text-black transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
