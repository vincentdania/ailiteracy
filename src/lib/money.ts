/** All amounts are whole kobo. ₦1 = 100 kobo. */
export const KOBO_PER_NAIRA = 100;

export function nairaToKobo(naira: number) {
  return Math.round(naira * KOBO_PER_NAIRA);
}

export function koboToNaira(kobo: number) {
  return kobo / KOBO_PER_NAIRA;
}

const formatter = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", minimumFractionDigits: 0, maximumFractionDigits: 2 });

/** Formats kobo as Nigerian Naira, e.g. 2_000_000 → "₦20,000". */
export function formatNaira(kobo: number) {
  return formatter.format(koboToNaira(kobo)).replace(/^NGN\s?/, "₦");
}
