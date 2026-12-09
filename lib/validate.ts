export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isNgPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 14;
}

export function required(value: string, label: string): string | null {
  if (!value.trim()) return `${label} is required`;
  return null;
}

export function minLength(value: string, min: number, label: string): string | null {
  if (value.trim().length < min) return `${label} must be at least ${min} characters`;
  return null;
}

export function maxLength(value: string, max: number, label: string): string | null {
  if (value.trim().length > max) return `${label} must be under ${max} characters`;
  return null;
}

export function positiveInt(value: number, label: string): string | null {
  if (!Number.isFinite(value) || value < 1) return `${label} must be at least 1`;
  return null;
}

export function firstError(...errors: Array<string | null | undefined>): string | null {
  return errors.find((error): error is string => Boolean(error)) ?? null;
}
