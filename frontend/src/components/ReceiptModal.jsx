import { useEffect, useState } from "react";
import ReceiptPrinterView from "./ReceiptPrinterView.jsx";

function ReceiptModal({
  isOpen,
  onClose,
  reminder,
  user,
  mode = "pass",
  billingAccount = null,
  showSkip = false,
}) {
  const [openSeq, setOpenSeq] = useState(0);

  useEffect(() => {
    if (!isOpen) return undefined;
    setOpenSeq((prev) => prev + 1);

    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !reminder) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#0A0A0A]/45 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-bar-rise relative my-auto w-full max-w-[600px] rounded-[28px] border border-[#0A0A0A]/12 bg-[#f8f6f3] px-5 py-4 sm:px-8 sm:py-5 shadow-[0_28px_80px_rgba(10,10,10,0.35)]"
      >
        {/* Top-Right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={
            mode === "invoice" ? "Close invoice popup" : "Close receipt popup"
          }
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#0A0A0A]/15 bg-white text-[#0A0A0A] cursor-pointer hover:bg-[#0A0A0A] hover:text-white transition-colors"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        <ReceiptPrinterView
          reminder={reminder}
          user={user}
          resetKey={openSeq}
          headingTag="h2"
          mode={mode}
          billingAccount={billingAccount}
          onSkip={showSkip ? onClose : null}
        />
      </div>
    </div>
  );
}

export default ReceiptModal;
