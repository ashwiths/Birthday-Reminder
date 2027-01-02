import { useEffect, useState } from "react";
import ThermalReceipt from "./ThermalReceipt.jsx";
import { downloadReceiptPng } from "../utils/downloadReceiptBill.js";

const PRINTER_COPY = {
  pass: {
    titleLeft: "Receipt",
    titleRight: "Print",
    promptIdle: "Click Print Receipt to print your birthday reminder pass.",
    promptPrinting: "Printing your birthday reminder pass...",
    promptReady: "Your birthday reminder pass is ready to tear & save.",
    printBtn: "Print Receipt",
    tearBtn: "Tear Receipt",
    downloadBtn: "Download Bill",
    downloadedBtn: "Bill Saved!",
  },
  invoice: {
    titleLeft: "Print",
    titleRight: "Invoice",
    promptIdle: "Click Print Invoice to print your payment invoice.",
    promptPrinting: "Printing your payment invoice...",
    promptReady: "Your payment invoice is ready to tear & save.",
    printBtn: "Print Invoice",
    tearBtn: "Tear Invoice",
    downloadBtn: "Download Invoice",
    downloadedBtn: "Invoice Saved!",
  },
};

function ReceiptPrinterView({
  reminder,
  user,
  resetKey = 0,
  headingTag = "h2",
  mode = "pass",
  billingAccount = null,
  onSkip = null,
}) {
  const [printed, setPrinted] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [printKey, setPrintKey] = useState(0);
  const [torn, setTorn] = useState(false);
  const [tearing, setTearing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const copy = PRINTER_COPY[mode] || PRINTER_COPY.pass;

  useEffect(() => {
    setPrinted(false);
    setPrinting(false);
    setPrintKey(0);
    setTorn(false);
    setTearing(false);
    setDownloaded(false);
  }, [resetKey]);

  useEffect(() => {
    if (!printed || printKey === 0) return undefined;
    setPrinting(true);
    const timer = setTimeout(() => setPrinting(false), 1650);
    return () => clearTimeout(timer);
  }, [printed, printKey]);

  const handlePrint = () => {
    setTorn(false);
    setTearing(false);
    setPrinted(true);
    setPrintKey((prev) => prev + 1);
  };

  const handleTear = () => {
    if (!printed || printing || torn || tearing) return;
    setTorn(true);
    setTearing(true);
    setTimeout(() => setTearing(false), 850);
  };

  const handleDownloadBill = async () => {
    if (!reminder || downloading) return;
    setDownloading(true);
    try {
      await downloadReceiptPng(reminder, user, { mode, billingAccount });
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2600);
    } finally {
      setDownloading(false);
    }
  };

  const Heading = headingTag;

  return (
    <div className="flex flex-col items-center text-center">
      <Heading
        id="receipt-modal-title"
        className="font-display text-[30px] sm:text-[36px] uppercase tracking-[0.02em] leading-none text-[#0A0A0A]"
      >
        {copy.titleLeft} <span className="text-[#e5392d]">{copy.titleRight}</span>
      </Heading>
      <p className="mt-1 mb-3.5 text-[12.5px] sm:text-[13.5px] font-medium text-[#525252]">
        {!printed
          ? copy.promptIdle
          : printing
            ? copy.promptPrinting
            : copy.promptReady}
      </p>

      <ThermalReceipt
        reminder={reminder}
        user={user}
        printKey={printKey}
        printed={printed}
        printing={printing}
        torn={torn}
        mode={mode}
        billingAccount={billingAccount}
      />

      <div
        className={`${
          printed ? "mt-2" : "mt-5"
        } w-full flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 sm:gap-2.5`}
      >
        {!printed ? (
          <>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e5392d] px-8 py-3.5 text-[13px] font-extrabold uppercase tracking-[0.04em] text-white whitespace-nowrap cursor-pointer shadow-[0_10px_24px_rgba(229,57,45,0.26)] hover:bg-[#0A0A0A] transition-colors"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9V2h12v7" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>{copy.printBtn}</span>
            </button>

            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#0A0A0A]/25 bg-white px-6 py-3.5 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-[#525252] whitespace-nowrap cursor-pointer hover:border-[#0A0A0A] hover:text-[#0A0A0A] transition-colors"
              >
                Skip for Now
              </button>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#0A0A0A] bg-white px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.03em] text-[#0A0A0A] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#0A0A0A] hover:text-white transition-colors"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 9V2h12v7" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>Re-Print</span>
            </button>

            <button
              type="button"
              disabled={printing || torn || tearing}
              onClick={handleTear}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.03em] whitespace-nowrap shrink-0 transition-colors ${
                torn || printing
                  ? "bg-[#0A0A0A]/15 text-[#525252] cursor-default"
                  : "bg-[#0A0A0A] text-white cursor-pointer hover:bg-[#222222]"
              }`}
            >
              <span>
                {torn ? "Torn ✓" : printing ? "Printing..." : copy.tearBtn}
              </span>
            </button>

            <button
              type="button"
              disabled={downloading}
              onClick={handleDownloadBill}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#e5392d] px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.03em] text-white whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_18px_rgba(229,57,45,0.24)] hover:bg-[#cc2e23] disabled:opacity-60 transition-colors"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3v12" />
                <path d="m7 10 5 5 5-5" />
                <path d="M5 21h14" />
              </svg>
              <span>
                {downloaded
                  ? copy.downloadedBtn
                  : downloading
                    ? "Saving..."
                    : copy.downloadBtn}
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default ReceiptPrinterView;
