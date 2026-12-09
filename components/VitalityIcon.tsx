/** Pulse + bolt mark from the Thruxta Neon Pulse identity. */
export function VitalityIcon({
  className = "h-6 w-6",
  title,
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      <path
        d="M3 24h9l3.2-9.5 3.6 19 3.1-12.2L25 24h4.5L22.2 6.5 39 27.2h-6.2L36.5 41 24.8 25.8H3z"
        fill="currentColor"
      />
      <path
        d="M3 24h9l3.2-9.5 3.6 19 3.1-12.2L25 24h4.5L22.2 6.5 39 27.2h-6.2L36.5 41 24.8 25.8H3z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
        opacity="0.35"
      />
    </svg>
  );
}
