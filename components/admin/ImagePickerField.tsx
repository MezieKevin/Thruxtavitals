"use client";

import { useId, useRef, useState } from "react";

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900";
const hintClass = "mt-1 text-xs font-normal text-zinc-500";
const errorClass = "mt-1 text-xs font-medium text-red-600";

export function ImagePickerField({
  label,
  value,
  onChange,
  placeholder,
  hint,
  previewAlt,
  className,
  showPathInput = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  previewAlt?: string;
  className?: string;
  /** Show a raw path/URL text field under the upload preview. */
  showPathInput?: boolean;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [pathOpen, setPathOpen] = useState(showPathInput);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setNote("");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await response.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
        storage?: string;
        warning?: string;
      };
      if (!response.ok || !data.url) {
        setError(data.error || "Upload failed");
        return;
      }
      onChange(data.url);
      setNote(
        data.warning ||
          (data.storage === "local"
            ? "Saved locally — add Cloudinary to host remotely."
            : "Uploaded."),
      );
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={className}>
      <p className="text-sm font-medium">{label}</p>
      {hint ? <p className={hintClass}>{hint}</p> : null}

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif"
        className="sr-only"
        onChange={(event) => void onFile(event.target.files?.[0])}
      />

      <label
        htmlFor={id}
        className={`mt-2 block w-full cursor-pointer overflow-hidden rounded-xl border border-dashed border-zinc-300 bg-zinc-50 text-left transition hover:border-zinc-500 hover:bg-zinc-100 ${
          uploading ? "pointer-events-none opacity-60" : ""
        }`}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt={previewAlt || label}
            className="pointer-events-none h-36 w-full object-cover"
          />
        ) : (
          <span className="flex h-36 items-center justify-center px-4 text-center text-sm text-zinc-500">
            {uploading ? "Uploading…" : "Click to upload an image"}
          </span>
        )}
      </label>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label
          htmlFor={id}
          className={`cursor-pointer text-xs font-semibold text-zinc-700 underline underline-offset-2 ${
            uploading ? "pointer-events-none opacity-60" : ""
          }`}
        >
          {uploading ? "Uploading…" : value ? "Replace image" : "Choose file"}
        </label>
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setNote("");
              setError("");
            }}
            className="text-xs font-semibold text-red-600 underline underline-offset-2"
          >
            Clear
          </button>
        ) : null}
        {!showPathInput ? (
          <button
            type="button"
            onClick={() => setPathOpen((open) => !open)}
            className="text-xs font-semibold text-zinc-500 underline underline-offset-2"
          >
            {pathOpen ? "Hide path" : "Paste path / URL"}
          </button>
        ) : null}
      </div>

      {pathOpen || showPathInput ? (
        <label className="mt-2 block text-xs font-medium text-zinc-600" htmlFor={`${id}-path`}>
          Image path or URL
          <input
            id={`${id}-path`}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder={placeholder}
            className={fieldClass}
          />
        </label>
      ) : null}

      {error ? <p className={errorClass}>{error}</p> : null}
      {note && !error ? <p className="mt-1 text-xs font-medium text-emerald-700">{note}</p> : null}
    </div>
  );
}
