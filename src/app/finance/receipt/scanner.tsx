"use client";

import { useState, useSyncExternalStore } from "react";
import { buttonVariants } from "@/components/ui/button";
import type { Match } from "@/lib/platform";
import { type DraftLine, parseFiscalQr, parseReceipt, sum } from "@/lib/receipt";
import { matchesAround, saveReceipt } from "../actions";

type Line = DraftLine & { productKey: string | null };

const noop = () => () => {};
const field = "h-10 rounded-full border bg-background px-3";
const primary = buttonVariants({ className: "h-10 rounded-full" });
const outline = buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" });

// datetime-local wants "YYYY-MM-DDTHH:MM" in local time.
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/**
 * Receipt OCR on the phone (ADR-020): the photo is read in a Web Worker and drawn on a canvas, and never sent anywhere —
 * there is no upload. Only the lines the person confirms go to Finance (ADR-009).
 */
export function Scanner() {
  const [status, setStatus] = useState<string | null>(null);
  const [store, setStore] = useState("");
  const [at, setAt] = useState(local(new Date()));
  const [lines, setLines] = useState<Line[] | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // The photo is shown from the device's own memory (a blob: URL) while the lines are checked; it is never sent.
  const [photo, setPhoto] = useState<string | null>(null);
  // A photo picked before the page is interactive would be lost silently: the picker waits until then.
  const ready = useSyncExternalStore(noop, () => true, () => false);

  async function read(file: File) {
    setError(null);
    setPhoto((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
    setStatus("Preparing the photo…");
    const bitmap = await createImageBitmap(file);
    // Fiscal QR first where the browser can read it: exact time and total (Chrome/Android; not Safari).
    let qr: ReturnType<typeof parseFiscalQr> = null;
    if ("BarcodeDetector" in window) {
      try {
        const detector = new (window as unknown as { BarcodeDetector: new (o: object) => { detect: (b: ImageBitmap) => Promise<{ rawValue: string }[]> } })
          .BarcodeDetector({ formats: ["qr_code"] });
        qr = (await detector.detect(bitmap)).map((c) => parseFiscalQr(c.rawValue)).find(Boolean) ?? null;
      } catch {
        qr = null;
      }
    }
    // Smaller and grey reads faster and no worse on thermal paper.
    const scale = Math.min(1, 1800 / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.filter = "grayscale(1) contrast(1.3)";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    setStatus("Reading the receipt… (the first time downloads the reader, about 10 MB)");
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker(["bul", "eng"], 1, {
      workerPath: "/ocr/worker.min.js",
      corePath: "/ocr/core",
      langPath: "/ocr/lang",
      workerBlobURL: false,
    });
    try {
      const { data } = await worker.recognize(canvas);
      const draft = parseReceipt(data.text);
      const time = qr?.purchasedAt ?? draft.purchasedAt ?? new Date();
      setStore(draft.store);
      setAt(local(time));
      setLines(draft.lines.map((l) => ({ ...l, productKey: null })));
      setMatches(await matchesAround(time.toISOString()));
      setStatus(draft.lines.length ? "Check every line: OCR makes mistakes." : "No lines found. Add them by hand below.");
      if (qr && Math.abs(qr.total - sum(draft.lines)) > 0.009) setError(`The receipt's QR code says the total is ${qr.total.toFixed(2)}; check the lines.`);
    } finally {
      await worker.terminate();
    }
  }

  const update = (i: number, change: Partial<Line>) => setLines((ls) => ls!.map((l, j) => (j === i ? { ...l, ...change } : l)));

  async function save() {
    if (!lines) return;
    setSaving(true);
    setError(null);
    const result = await saveReceipt({
      receiptId: crypto.randomUUID(),
      store: store.trim() || "Receipt",
      purchasedAt: new Date(at).toISOString(),
      lines: lines.filter((l) => l.name.trim()).map((l) => ({ name: l.name.trim(), amount: l.amount, productKey: l.productKey })),
    });
    // On success the action redirects; an answer here is a refusal.
    if (result?.error) setError(result.error);
    setSaving(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <label className={`${primary} w-fit cursor-pointer ${ready ? "" : "pointer-events-none opacity-50"}`}>
        📷 Take or pick a photo
        <input
          type="file"
          accept="image/*"
          capture="environment"
          disabled={!ready}
          className="sr-only"
          onChange={(e) => e.target.files?.[0] && read(e.target.files[0]).catch(() => setStatus("Could not read this photo. Try another one."))}
        />
      </label>
      <p className="text-sm text-muted-foreground">The photo stays on this device; only the lines you confirm are saved.</p>
      {status && <p role="status" className="text-sm">{status}</p>}
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element -- a local blob: URL; next/image cannot optimise it.
        <img src={photo} alt="Your receipt photo (stays on this device)" className="max-h-[35vh] w-full rounded-2xl border object-contain" />
      )}

      {lines && (
        <section aria-label="Receipt" className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="store">Store</label>
            <input id="store" value={store} onChange={(e) => setStore(e.target.value)} placeholder="Store" maxLength={100} className={`${field} min-w-0 flex-1`} />
            <label className="sr-only" htmlFor="at">Date and time</label>
            <input id="at" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className={field} />
          </div>
          <ul className="flex flex-col gap-2">
            {lines.map((l, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-2">
                <label className="sr-only" htmlFor={`name-${i}`}>Line {i + 1}</label>
                <input id={`name-${i}`} value={l.name} onChange={(e) => update(i, { name: e.target.value })} maxLength={100} className={`${field} min-w-0 flex-1`} />
                <label className="sr-only" htmlFor={`amount-${i}`}>Amount of line {i + 1}</label>
                <input
                  id={`amount-${i}`}
                  inputMode="decimal"
                  defaultValue={l.amount.toFixed(2)}
                  onChange={(e) => update(i, { amount: Number(e.target.value.replace(",", ".")) || 0 })}
                  className={`${field} w-24`}
                />
                {matches.length > 0 && (
                  <>
                    <label className="sr-only" htmlFor={`match-${i}`}>Shopping product for line {i + 1}</label>
                    <select id={`match-${i}`} value={l.productKey ?? ""} onChange={(e) => update(i, { productKey: e.target.value || null })} className={field}>
                      <option value="">not from the list</option>
                      {matches.filter((m) => m.productKey).map((m) => (
                        <option key={m.productKey} value={m.productKey!}>{m.name}</option>
                      ))}
                    </select>
                  </>
                )}
                <button type="button" onClick={() => setLines((ls) => ls!.filter((_, j) => j !== i))} className={outline} aria-label={`Remove line ${i + 1}`}>✕</button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setLines((ls) => [...ls!, { name: "", amount: 0, productKey: null }])} className={`${outline} w-fit`}>
            + Add a line
          </button>
          <p>
            Total: <b>{sum(lines).toFixed(2)} EUR</b>
          </p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <button type="button" onClick={save} disabled={saving || lines.length === 0} className={`${primary} w-fit`}>
            Save receipt
          </button>
        </section>
      )}
    </div>
  );
}
