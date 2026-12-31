import { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import ReceiptPrinterView from "../components/ReceiptPrinterView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { loadLastReminder } from "../utils/downloadReminderCard.js";

const RECEIPT_DOTS = [
  { left: "4%", top: "24%", w: 11, h: 8, rotate: -26, anim: "confetti-dot-a", dur: "4.3s", delay: "-1.0s" },
  { left: "9%", top: "70%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-2.1s" },
  { left: "93%", top: "22%", w: 9, h: 9, rotate: 0, anim: "confetti-dot-b", dur: "4.4s", delay: "-1.3s" },
  { left: "91%", top: "72%", w: 12, h: 8, rotate: -36, anim: "confetti-dot-c", dur: "4.9s", delay: "-0.7s" },
];

function ReceiptPage() {
  const { user } = useAuth();
  const location = useLocation();

  const reminder = useMemo(() => {
    const stateReminder =
      location.state?.reminder ||
      (location.state?.friend_name ? location.state : null);
    return stateReminder || loadLastReminder();
  }, [location.state]);

  if (!reminder) {
    return (
      <div className="min-h-screen w-full bg-[#f8f6f3] text-[#0A0A0A] flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-[460px] rounded-[28px] border border-[#0A0A0A]/12 bg-white p-8 sm:p-10 text-center shadow-[0_18px_46px_rgba(10,10,10,0.06)]">
            <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
              No receipt to print yet
            </h1>
            <p className="mt-2 text-[14px] font-medium text-[#525252]">
              Save a birthday reminder first to print your receipt pass.
            </p>
            <Link
              to="/date-fix"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#e5392d] px-7 py-3 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white hover:bg-[#0A0A0A] transition-colors"
            >
              <span>Pick a Birthday Date</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#f8f6f3] text-[#0A0A0A] flex flex-col">
      {RECEIPT_DOTS.map((dot, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`pointer-events-none hidden md:block absolute rounded-full bg-[#e5392d] ${dot.anim}`}
          style={{
            left: dot.left,
            top: dot.top,
            width: `${dot.w}px`,
            height: `${dot.h}px`,
            "--dot-rot": `${dot.rotate}deg`,
            "--dur": dot.dur,
            "--delay": dot.delay,
          }}
        />
      ))}

      <Navbar />

      <main className="relative z-10 flex-1 w-full max-w-[720px] mx-auto px-5 sm:px-8 pt-6 sm:pt-8 pb-12 flex flex-col items-center justify-center text-center">
        <ReceiptPrinterView reminder={reminder} user={user} headingTag="h1" />

        <Link
          to="/"
          className="mt-5 text-[13px] font-bold text-[#6E665F] hover:text-[#e5392d] underline-offset-4 hover:underline transition-colors"
        >
          &larr; Back to Home
        </Link>
      </main>
    </div>
  );
}

export default ReceiptPage;
