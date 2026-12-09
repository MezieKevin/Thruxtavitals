"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Option = { value: string; label: string };

export function SiteSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className = "mt-1 w-full rounded-lg border border-black/20 bg-white px-3 py-2 text-black outline-none ring-[#c9fa49] focus:ring-2",
}: {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}) {
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [box, setBox] = useState({ left: 0, width: 0, top: 0, maxHeight: 240 });
  const items = placeholder ? [{ value: "", label: placeholder }, ...options] : options;
  const selected = items.find((item) => item.value === value);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(120, Math.min(240, openUp ? spaceAbove : spaceBelow));
      setBox({
        left: rect.left,
        width: rect.width,
        top: openUp ? rect.top - maxHeight - 4 : rect.bottom + 4,
        maxHeight,
      });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [open]);

  function move(direction: 1 | -1) {
    const index = items.findIndex((item) => item.value === value);
    const next = items[(index + direction + items.length) % items.length];
    if (next) onChange(next.value);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      move(1);
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      move(-1);
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen((current) => !current);
    }
  }

  const menu =
    open && mounted
      ? createPortal(
          <ul
            ref={menuRef}
            id={listId}
            role="listbox"
            style={{ left: box.left, top: box.top, width: box.width, maxHeight: box.maxHeight }}
            className="fixed z-[120] overflow-auto rounded-lg border border-black/15 bg-white py-1 text-sm text-black shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
          >
            {items.map((item) => {
              const active = item.value === value;
              return (
                <li key={item.value || "placeholder"} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChange(item.value);
                      setOpen(false);
                      buttonRef.current?.focus();
                    }}
                    className={`block w-full px-3 py-2 text-left ${
                      active ? "bg-[#c9fa49] font-medium" : "hover:bg-[#c9fa49]/40"
                    } ${item.value === "" ? "text-black/45" : ""}`}
                  >
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onKeyDown}
        className={`flex items-center justify-between gap-2 bg-white text-left text-black disabled:opacity-60 ${className}`}
      >
        <span className={selected && selected.value !== "" ? "truncate" : "truncate text-black/45"}>
          {selected?.label || placeholder || "Select"}
        </span>
        <span className={`inline-flex shrink-0 text-[#c9fa49] ${open ? "rotate-180" : ""}`}>
          <svg viewBox="0 0 20 20" aria-hidden className="h-4 w-4">
            <path
              d="M5.5 7.5 10 12l4.5-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
      {menu}
    </>
  );
}
