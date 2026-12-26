// Reads the text OCR found on a Bulgarian fiscal receipt into editable lines. OCR on thermal paper is rough, so this
// only proposes: the person confirms or corrects every line before anything is saved (ADR-009).
// Price rule from receipt_snap: the amount is the last number on the line, with two decimals.

export type DraftLine = { name: string; amount: number };
export type Draft = { store: string; purchasedAt: Date | null; lines: DraftLine[]; total: number | null };

// "1.69 Б", "1.52-Б", "7:96 в" (OCR reads "." as ":"), "12.00 B"; the VAT group letter and a trailing "-" are optional.
const PRICE = /(-?)(\d{1,4})[.,:](\d{2})\s*(-?)\s*[A-ZА-Яa-zа-я]?\s*[#|;:]*\s*$/;
const QUANTITY = /^[^\dA-Za-zА-Яа-я]*\d+[.,]\d{3}\s*[xхXХ*]\s*\d+[.,]\d{2}\s*$/;
const TOTAL = /(ОБЩА|0БЩА|OБЩА)\s*СУМА/i;
const SUBTOTAL = /МЕЖДИННА\s*СУМА/i;
const DISCOUNT = /^(ОТСТЪПК|OTCT|ОТСТ)/i;
const DATE_TIME = /(\d{2})[.](\d{2})[.](\d{4})\s+(\d{2}):(\d{2}):(\d{2})/;

function amountOf(m: RegExpMatchArray): number {
  const value = Number(`${m[2]}.${m[3]}`);
  return m[1] === "-" || m[4] === "-" ? -value : value;
}

/** The text before the price, without OCR noise at the edges. */
function nameOf(line: string, m: RegExpMatchArray): string {
  return line
    .slice(0, m.index)
    .replace(/^[#*|.,'"“„~\-\s]+/, "")
    .replace(/[\s|.,:;#'"“„~\-]+$/, "")
    .trim();
}

export function parseReceipt(text: string): Draft {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const store = (lines[0] ?? "").replace(/\s+(ЕООД|ООД|ЕАД|АД)(?=[\s.,]|$).*$/i, "").replace(/[^\p{L}\p{N}\s.-]/gu, "").trim();
  const dt = text.match(DATE_TIME);
  const purchasedAt = dt ? new Date(Number(dt[3]), Number(dt[2]) - 1, Number(dt[1]), Number(dt[4]), Number(dt[5]), Number(dt[6])) : null;

  const items: DraftLine[] = [];
  let total: number | null = null;
  let pendingName = "";
  let started = false;
  for (const line of lines) {
    if (TOTAL.test(line)) {
      const m = line.match(PRICE);
      total = m ? Math.abs(amountOf(m)) : null;
      break;
    }
    if (SUBTOTAL.test(line)) break;
    // Items start after the receipt's header (the "УНП" number line, or the first priced line).
    if (/УНП|YH[:;]|УНП:/i.test(line)) {
      started = true;
      continue;
    }
    if (QUANTITY.test(line) || line.startsWith("#")) continue;
    const m = line.match(PRICE);
    if (!m) {
      if (started) pendingName = line.replace(/[^\p{L}\p{N}\s.,%]/gu, "").trim();
      continue;
    }
    started = true;
    let amount = amountOf(m);
    const name = nameOf(line, m) || pendingName;
    if (DISCOUNT.test(name)) amount = -Math.abs(amount);
    pendingName = "";
    if (!name || Math.abs(amount) > 10_000) continue;
    items.push({ name: DISCOUNT.test(name) ? "Discount" : name, amount });
  }
  return { store, purchasedAt, lines: items, total };
}

/** Fiscal receipt QR (Наредба Н-18, app. 18а): FMIN*number*YYYY-MM-DD*HH:MM:SS*total. */
export function parseFiscalQr(value: string): { purchasedAt: Date; total: number } | null {
  const m = value.trim().match(/^[^*]+\*[^*]+\*(\d{4})-(\d{2})-(\d{2})\*(\d{2}):(\d{2}):(\d{2})\*(\d+(?:[.,]\d{1,2})?)$/);
  if (!m) return null;
  return {
    purchasedAt: new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6])),
    total: Number(m[7].replace(",", ".")),
  };
}

export const sum = (lines: DraftLine[]) => Math.round(lines.reduce((s, l) => s + l.amount, 0) * 100) / 100;
