import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import ReceiptModal from "../components/ReceiptModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { formatBirthdayLabel } from "../utils/calendarUtils.js";
import {
  clearLastReminder,
  loadLastReminder,
  saveLastReminder,
} from "../utils/downloadReminderCard.js";
import { getTimingLabel } from "../utils/wishTemplates.js";

const CELEBRATION_DOTS = [
  { left: "4%", top: "22%", w: 12, h: 9, rotate: -26, anim: "confetti-dot-a", dur: "4.2s", delay: "-0.8s" },
  { left: "10%", top: "68%", w: 8, h: 8, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-1.9s" },
  { left: "16%", top: "36%", w: 6, h: 6, rotate: 0, anim: "confetti-dot-c", dur: "4.7s", delay: "-0.5s" },
  { left: "92%", top: "20%", w: 10, h: 8, rotate: 32, anim: "confetti-dot-b", dur: "4.4s", delay: "-1.3s" },
  { left: "86%", top: "64%", w: 12, h: 8, rotate: -42, anim: "confetti-dot-c", dur: "4.8s", delay: "-2.2s" },
  { left: "94%", top: "78%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-a", dur: "4.0s", delay: "-0.9s" },
];

function getChannelDisplay(channel) {
  if (channel === "whatsapp") return "WhatsApp";
  if (channel === "both") return "Email & WhatsApp";
  return "Email";
}

function SuccessPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [receiptOpen, setReceiptOpen] = useState(false);
  const autoOpenedRef = useRef(false);

  const reminder = useMemo(() => {
    const stateReminder =
      location.state?.reminder ||
      (location.state?.friend_name ? location.state : null);
    return stateReminder || loadLastReminder();
  }, [location.state]);

  useEffect(() => {
    if (!reminder || autoOpenedRef.current) return undefined;

    const timer = setTimeout(() => {
      if (autoOpenedRef.current) return;
      autoOpenedRef.current = true;
      saveLastReminder(reminder);
      setReceiptOpen(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, [reminder]);

  const handleOpenReceipt = () => {
    if (!reminder) return;
    autoOpenedRef.current = true;
    saveLastReminder(reminder);
    setReceiptOpen(true);
  };

  const handleDone = () => {
    clearLastReminder();
    navigate("/");
  };

  if (!reminder) {
    return (
      <div className="hero-canvas relative min-h-screen w-full overflow-x-clip text-[#0A0A0A] flex flex-col">
        <Navbar />
        <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-[460px] rounded-[28px] border border-[#0A0A0A]/12 bg-white p-8 sm:p-10 text-center shadow-[0_18px_46px_rgba(10,10,10,0.06)]">
            <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
              No saved reminder found
            </h1>
            <p className="mt-2 text-[14px] font-medium text-[#525252]">
              Pick a birthday date to create your next reminder.
            </p>
            <Link
              to="/date-fix"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#F91001] px-7 py-3 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white hover:bg-[#0A0A0A] transition-colors"
            >
              <span>Pick a Birthday Date</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const formattedDate = formatBirthdayLabel(
    reminder.birth_month,
    reminder.birth_day
  );
  const channelLabel = getChannelDisplay(reminder.channel);
  const timingLabel = getTimingLabel(reminder.timing);
  const repeatLabel = reminder.repeat_yearly ? "Every year" : "One-time";

  return (
    <div className="hero-canvas relative min-h-screen w-full overflow-x-clip text-[#0A0A0A] flex flex-col">
      {/* Subtle Celebratory Confetti Dots */}
      {CELEBRATION_DOTS.map((dot, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`pointer-events-none hidden md:block absolute rounded-full bg-[#F91001] ${dot.anim}`}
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

      <main className="relative z-10 flex-1 w-full max-w-[680px] mx-auto px-6 py-8 sm:py-10 flex flex-col items-center justify-center text-center">
        {/* Animated SVG Checkmark */}
        <div className="relative flex h-24 w-24 items-center justify-center mb-5">
          <span
            aria-hidden="true"
            className="tick-pulse absolute inset-0 rounded-full border-[2px] border-[#F91001]/45"
          />
          <svg
            viewBox="0 0 96 96"
            className="h-24 w-24"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="48"
              cy="48"
              r="40"
              stroke="#F91001"
              strokeWidth="5"
              strokeLinecap="round"
              transform="rotate(-90 48 48)"
              className="tick-circle"
            />
            <path
              d="M31 49.5L42.5 61L66 37"
              stroke="#0A0A0A"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="tick-check"
            />
          </svg>
        </div>

        {/* Badge + Headline + Subtitle */}
        <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-white">
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
          All Set &middot; Saved
        </span>

        <h1 className="mt-3 text-[34px] sm:text-[46px] font-extrabold tracking-[-0.03em] leading-[1.06] text-[#0A0A0A]">
          You&apos;re{" "}
          <span className="font-display font-normal uppercase tracking-[0.02em] text-[#F91001]">
            All Set!
          </span>
        </h1>

        <p className="mt-2.5 max-w-xl text-[15px] sm:text-[16px] font-medium text-[#525252] leading-relaxed">
          Your birthday reminder for{" "}
          <strong className="font-bold text-[#0A0A0A]">
            {reminder.friend_name}
          </strong>{" "}
          is locked in for{" "}
          <strong className="font-bold text-[#F91001] whitespace-nowrap">
            {formattedDate}
          </strong>
          .
        </p>

        {/* Compact Reminder Summary Card */}
        <section
          aria-label="Saved reminder summary"
          className="mt-7 w-full rounded-[26px] border border-[#0A0A0A]/12 bg-white p-6 sm:p-7 text-left shadow-[0_14px_34px_rgba(10,10,10,0.06)]"
        >
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            <div>
              <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                Friend&apos;s Name
              </dt>
              <dd className="mt-1 text-[15px] font-extrabold text-[#0A0A0A]">
                {reminder.friend_name}
              </dd>
            </div>

            <div>
              <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                Birthday Date
              </dt>
              <dd className="mt-1 text-[15px] font-extrabold text-[#F91001]">
                {formattedDate}
              </dd>
            </div>

            <div>
              <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                Channel
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-[#0A0A0A]">
                {channelLabel}
              </dd>
            </div>

            <div>
              <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                Recipient
              </dt>
              <dd className="mt-1 text-[13.5px] font-bold text-[#0A0A0A] break-all space-y-0.5">
                {reminder.recipient_email && <p>{reminder.recipient_email}</p>}
                {reminder.recipient_whatsapp && (
                  <p>{reminder.recipient_whatsapp}</p>
                )}
              </dd>
            </div>

            <div>
              <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                Alert Timing
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-[#0A0A0A]">
                {timingLabel}
              </dd>
            </div>

            <div>
              <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                Yearly Repeat
              </dt>
              <dd className="mt-1 text-[14px] font-bold text-[#0A0A0A]">
                {repeatLabel}
              </dd>
            </div>
          </dl>
        </section>

        {/* Action Buttons */}
        <div className="mt-7 w-full flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleOpenReceipt}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F91001] px-6 py-3 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer shadow-[0_10px_22px_rgba(249,16,1,0.22)] hover:bg-[#cc2e23] transition-colors"
          >
            <svg
              width="15"
              height="15"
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
            <span>Download</span>
          </button>

          <button
            type="button"
            onClick={handleDone}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-7 py-3 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer hover:bg-[#F91001] transition-colors"
          >
            <span>Done</span>
            <span aria-hidden="true">&rarr;</span>
          </button>
        </div>

        <Link
          to="/date-fix"
          className="mt-5 text-[13px] font-bold text-[#6E665F] hover:text-[#F91001] underline-offset-4 hover:underline transition-colors"
        >
          Add another birthday
        </Link>
      </main>

      <ReceiptModal
        isOpen={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        reminder={reminder}
        user={user}
      />
    </div>
  );
}

export default SuccessPage;
