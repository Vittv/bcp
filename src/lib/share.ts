import { formatIsoDate } from "./calendar/date";
import { PWA_URL } from "./release";

export function officePermalink(
  date: { year: number; month: number; day: number },
  office?: string,
): string {
  const params = [`date=${formatIsoDate(date)}`];
  if (office) params.push(`office=${encodeURIComponent(office)}`);
  return `${PWA_URL}?${params.join("&")}`;
}

export async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
