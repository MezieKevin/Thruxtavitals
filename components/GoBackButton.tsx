"use client";

export function GoBackButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (typeof window === "undefined") return;
        if (window.history.length > 1) {
          window.history.back();
          return;
        }
        window.location.assign("/");
      }}
    >
      Take me back
    </button>
  );
}
