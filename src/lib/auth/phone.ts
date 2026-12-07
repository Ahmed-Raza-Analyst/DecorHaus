export function normalizePakistaniPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let local: string | null = null;
  if (digits.length === 11 && digits.startsWith("03")) local = digits;
  else if (digits.length === 12 && digits.startsWith("923")) local = `0${digits.slice(2)}`;
  else if (digits.length === 13 && digits.startsWith("00923")) local = `0${digits.slice(4)}`;
  else if (digits.length === 10 && digits.startsWith("3")) local = `0${digits}`;
  if (!local) return null;
  return `+92${local.slice(1)}`;
}

export function phoneVariants(phone: string): string[] {
  const normalized = normalizePakistaniPhone(phone);
  if (!normalized) return [phone];
  const local = `0${normalized.slice(3)}`;
  const noPlus = normalized.slice(1);
  const withZeroZero = `00${noPlus}`;
  return Array.from(new Set([phone, normalized, local, noPlus, withZeroZero]));
}
