export function StarRating({
  rating,
  className = "text-xs text-[#d4af37] tracking-tight",
}: {
  rating: number;
  className?: string;
}) {
  const value = Math.min(5, Math.max(0, Math.round(rating)));
  return (
    <span className={className} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(value)}
      <span className="text-black/20">{"★".repeat(5 - value)}</span>
    </span>
  );
}
