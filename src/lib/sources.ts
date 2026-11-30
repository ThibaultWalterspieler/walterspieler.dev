import { formatDateToDayMonthYear } from "@/lib/date";

/**
 * The text after a source's link: who published it and when, either of
 * which may be missing ("Oxc blog, 22 July 2026").
 */
export function sourceDetails(
  publisher: string | null | undefined,
  date: string | null | undefined,
): string | null {
  const parts = [
    publisher?.trim(),
    date ? formatDateToDayMonthYear(date) : undefined,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : null;
}

/**
 * Checks a source's web address before the admin saves it. Only http and
 * https are links a reader can follow; errors are worded for the editor.
 */
export function validateSourceUrl(
  value: string | null | undefined,
): true | string {
  const url = value?.trim();
  if (!url) return "Add the source's web address.";
  if (!/^https?:\/\//i.test(url)) {
    return 'Start the address with "https://" or "http://".';
  }
  return URL.canParse(url) || "This isn't a web address.";
}
