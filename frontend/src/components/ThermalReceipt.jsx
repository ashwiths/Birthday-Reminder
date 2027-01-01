import { useMemo } from "react";
import {
  buildThermalDocument,
  generateBarcodePattern,
} from "../utils/downloadReceiptBill.js";

function SawtoothEdge({ position }) {
  // 24 crisp sawtooth teeth across 360px SVG width
  const teeth = 24;
  const step = 360 / teeth;
  const points = [];

  if (position === "top") {
    points.push("0,10");
    for (let i = 0; i < teeth; i += 1) {
      points.push(`${i * step + step / 2},0`);
      points.push(`${(i + 1) * step},10`);
    }
    points.push("360,10");
  } else {
    points.push("0,0");
    for (let i = 0; i < teeth; i += 1) {
      points.push(`${i * step + step / 2},10`);
      points.push(`${(i + 1) * step},0`);
    }
    points.push("360,0");
  }

  return (
    <svg
      viewBox="0 0 360 10"
      preserveAspectRatio="none"
      className="block w-full h-[10px]"
      aria-hidden="true"
    >
      <polygon points={points.join(" ")} fill="#FFFFFF" />
    </svg>
  );
}

function ThermalReceipt({
  reminder,
  user,
  printKey,
  printed = true,
  printing = false,
  torn = false,
  mode = "pass",
  billingAccount = null,
}) {
  const doc = useMemo(
    () => buildThermalDocument(reminder, user, mode, billingAccount),
    [reminder, user, mode, billingAccount]
  );

  const { bars, totalWidth } = useMemo(
    () => generateBarcodePattern(doc.barcodeSeed),
    [doc.barcodeSeed]
  );

  return (
    <div className="relative w-full max-w-[384px] mx-auto flex flex-col items-center">
      {/* Matte-Black Printer Slot */}
      <div
        className={`relative z-20 w-full rounded-full bg-[#161616] px-4 py-2.5 shadow-[0_12px_26px_rgba(10,10,10,0.22)] border border-white/10 ${
          printing ? "printer-body-active" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="h-[10px] flex-1 rounded-full bg-[#050505] shadow-[inset_0_2px_5px_rgba(0,0,0,0.9)] border-b border-white/10" />
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full bg-[#e5392d] shadow-[0_0_8px_#e5392d] shrink-0 ${
              printing ? "printer-led-busy" : ""
            }`}
          />
        </div>
      </div>

      {/* Clipped Slit Output Window (hidden until user clicks Print) */}
      {printed && (
        <div
          className={`relative z-10 w-[88%] max-w-[338px] -mt-[6px] pt-[4px] ${
            torn ? "pb-9" : "pb-2"
          }`}
          style={{ clipPath: "inset(0px -90px -100px -90px)" }}
        >
          {/* Recessed Slit Exit Shadow & Active Thermal Printhead Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[4px] left-0 right-0 z-30 h-4 bg-gradient-to-b from-[#0A0A0A]/22 via-[#0A0A0A]/8 to-transparent"
          />
          {printing && (
            <div
              aria-hidden="true"
              className="printer-head-glow pointer-events-none absolute top-[4px] left-2 right-2 z-30 h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#ff3b30]/85 to-transparent blur-[1px]"
            />
          )}

          {/* Tiny Torn Paper Stub Remaining Inside Printer Slit */}
          {torn && (
            <div
              aria-hidden="true"
              className="relative z-0 mx-auto w-full bg-white h-[7px] shadow-sm"
            >
              <div className="rotate-180">
                <SawtoothEdge position="top" />
              </div>
            </div>
          )}

          {/* Animated Receipt / Invoice Sheet */}
          <div
            key={printKey}
            className={
              torn
                ? "receipt-tear-anim relative z-10 drop-shadow-[0_22px_32px_rgba(10,10,10,0.22)]"
                : "receipt-print-anim relative z-10 drop-shadow-[0_14px_24px_rgba(10,10,10,0.12)]"
            }
          >
            {/* Jagged Top Edge Revealed Once Torn */}
            {torn && <SawtoothEdge position="top" />}

            <div
              className="bg-white px-5 pt-4 pb-2.5 text-[#0A0A0A] border-x border-[#0A0A0A]/8"
              style={{
                fontFamily:
                  '"Courier New", ui-monospace, SFMono-Regular, Menlo, monospace',
              }}
            >
              {/* Perforated Tear Line While Attached */}
              {!torn && (
                <div
                  aria-hidden="true"
                  className="-mx-5 -mt-1.5 mb-2.5 border-b border-dashed border-[#0A0A0A]/20"
                />
              )}

              {/* Header */}
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-dashed border-[#0A0A0A]/20">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e5392d] font-sans text-[10px] font-extrabold text-white">
                  BR
                </span>
                <div className="min-w-0 text-left">
                  <p className="text-[11.5px] font-extrabold tracking-[0.04em] text-[#0A0A0A] leading-tight">
                    {doc.headerTitle}
                  </p>
                  <p className="text-[9px] font-bold tracking-[0.08em] text-[#737373]">
                    {doc.headerSubtitle}
                  </p>
                </div>
              </div>

              {/* Hero Centerpiece */}
              <div className="py-2.5 border-b border-dashed border-[#0A0A0A]/20 text-left">
                <div className="font-display font-normal text-[36px] sm:text-[40px] tracking-[0.02em] leading-none text-[#0A0A0A]">
                  {doc.heroValue}
                </div>
                <p className="mt-1 text-[9px] font-extrabold tracking-[0.06em] text-[#e5392d]">
                  {doc.heroSublabel}
                </p>
              </div>

              {/* Clean Itemized Rows (baseline-aligned left/right) */}
              <div className="py-2 space-y-1 text-[11px]">
                {doc.rows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-baseline justify-between gap-4 w-full leading-[1.35]"
                  >
                    <span className="shrink-0 font-bold text-[#666666] whitespace-nowrap">
                      {row.label}
                    </span>
                    <span
                      className={`min-w-0 font-bold text-[#0A0A0A] text-right ${
                        row.breakAll ? "break-all" : "break-words"
                      }`}
                    >
                      {row.value}
                    </span>
                  </div>
                ))}

                {/* Note / Summary Box */}
                <div className="pt-1">
                  <span className="block text-[9.5px] font-bold tracking-[0.05em] text-[#666666] mb-1 text-left">
                    {doc.noteLabel}
                  </span>
                  <div className="max-h-[68px] overflow-y-auto rounded-lg border border-[#0A0A0A]/10 bg-[#FAF7F4] px-2.5 py-1.5 text-left text-[11px] font-medium leading-snug text-[#1F1F1F] whitespace-pre-wrap break-words">
                    {doc.noteText}
                  </div>
                </div>
              </div>

              {/* Status Summary Row */}
              <div className="flex items-baseline justify-between gap-4 w-full border-t-[1.5px] border-[#0A0A0A]/25 pt-2 pb-1.5 text-[12px] font-extrabold leading-[1.35]">
                <span className="shrink-0 text-[#0A0A0A] whitespace-nowrap">
                  {doc.statusLabel}
                </span>
                <span className="text-[#e5392d] text-right whitespace-nowrap">
                  {doc.statusValue}
                </span>
              </div>

              {/* Footer + Barcode + ID & Subtle Pill Tag */}
              <div className="pt-0.5 text-center">
                <p className="text-[10.5px] font-extrabold tracking-[0.05em] text-[#0A0A0A]">
                  {doc.footerLine}
                </p>

                <svg
                  viewBox={`0 0 ${totalWidth} 36`}
                  preserveAspectRatio="none"
                  className="mx-auto mt-1.5 h-7 w-[80%]"
                  role="img"
                  aria-label={`Barcode ${doc.barcodeSeed}`}
                >
                  {bars.map((bar, idx) => (
                    <rect
                      key={idx}
                      x={bar.x}
                      y={0}
                      width={bar.w}
                      height={36}
                      fill="#0A0A0A"
                    />
                  ))}
                </svg>

                <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5 text-[9px] font-bold tracking-[0.06em]">
                  <span className="text-[#525252]">{doc.metaLeft}</span>
                  <span className="rounded-full border border-[#0A0A0A]/15 bg-[#FAF7F4] px-2 py-0.5 text-[8px] font-extrabold text-[#0A0A0A]">
                    {doc.metaPill}
                  </span>
                </div>
                <p className="mt-0.5 text-[8px] font-semibold tracking-[0.05em] text-[#999999]">
                  {doc.deliveryNote}
                </p>
              </div>
            </div>

            {/* Jagged Bottom Sawtooth Edge */}
            <SawtoothEdge position="bottom" />
          </div>
        </div>
      )}
    </div>
  );
}

export default ThermalReceipt;
