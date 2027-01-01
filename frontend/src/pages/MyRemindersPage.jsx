import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import ReceiptModal from "../components/ReceiptModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { deleteBirthday, getBirthdays } from "../services/birthdayService.js";
import { MONTH_NAMES, formatBirthdayLabel } from "../utils/calendarUtils.js";
import {
  getDaysUntilBirthday,
  getReceiptChannelLabel,
  getReceiptRecipient,
} from "../utils/downloadReceiptBill.js";
import { getTimingLabel } from "../utils/wishTemplates.js";

const REMINDER_DOTS = [
  { left: "2.4%", top: "24%", w: 11, h: 8, rotate: -26, anim: "confetti-dot-a", dur: "4.4s", delay: "-1.0s" },
  { left: "3.4%", top: "68%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-2.1s" },
  { left: "96.6%", top: "22%", w: 9, h: 9, rotate: 0, anim: "confetti-dot-b", dur: "4.2s", delay: "-1.5s" },
  { left: "95.6%", top: "70%", w: 11, h: 8, rotate: -36, anim: "confetti-dot-c", dur: "4.8s", delay: "-0.8s" },
];

function formatCountdownLabel(month, day) {
  const days = getDaysUntilBirthday(month, day);
  if (days === 0) return "TODAY";
  if (days === 1) return "TOMORROW";
  return `IN ${days} DAYS`;
}

function getShortMonth(month) {
  return (MONTH_NAMES[(month || 1) - 1] || "JAN").slice(0, 3).toUpperCase();
}

function getPaddedDay(day) {
  return String(day || 1).padStart(2, "0");
}

function CardActions({
  item,
  dark = false,
  isConfirming,
  isDeleting,
  onPrintPass,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}) {
  const printClasses = dark
    ? "inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[11.5px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] cursor-pointer hover:bg-[#F91001] hover:text-white transition-colors"
    : "inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer hover:bg-[#F91001] transition-colors";

  const deleteGhostClasses = dark
    ? "rounded-full border border-white/25 px-4 py-2 text-[11px] font-bold text-white/75 cursor-pointer hover:border-[#F91001] hover:text-white transition-colors"
    : "rounded-full border border-[#0A0A0A]/15 px-3.5 py-2 text-[11px] font-bold text-[#6E665F] cursor-pointer hover:border-[#F91001] hover:text-[#F91001] transition-colors";

  const cancelClasses = dark
    ? "rounded-full border border-white/25 px-3.5 py-2 text-[11px] font-bold text-white/80 cursor-pointer hover:border-white"
    : "rounded-full border border-[#0A0A0A]/20 px-3 py-2 text-[11px] font-bold text-[#525252] cursor-pointer hover:border-[#0A0A0A]";

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <button type="button" onClick={() => onPrintPass(item)} className={printClasses}>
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
        <span>Print Pass</span>
      </button>

      {isConfirming ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => onConfirmDelete(item.id)}
            className="rounded-full bg-[#F91001] px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer hover:bg-[#cc2e23] disabled:opacity-60 transition-colors"
          >
            {isDeleting ? "Removing..." : "Confirm"}
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancelDelete}
            className={cancelClasses}
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onRequestDelete(item.id)}
          className={deleteGhostClasses}
        >
          Remove
        </button>
      )}
    </div>
  );
}

function MyRemindersPage() {
  const { user, initializing } = useAuth();
  const [birthdays, setBirthdays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [selectedPass, setSelectedPass] = useState(null);

  const loadReminders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const res = await getBirthdays();
      setBirthdays(Array.isArray(res?.birthdays) ? res.birthdays : []);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Could not load your birthday reminders right now."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadReminders();
    } else {
      setBirthdays([]);
    }
  }, [user, loadReminders]);

  const handleDelete = async (id) => {
    setDeletingId(id);
    setError("");
    try {
      await deleteBirthday(id);
      setBirthdays((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Could not delete this reminder right now."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const sortedAndFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? birthdays.filter((b) => {
          const hay = [
            b.friend_name,
            b.relationship,
            b.recipient_email,
            b.recipient_whatsapp,
            formatBirthdayLabel(b.birth_month, b.birth_day),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          return hay.includes(q);
        })
      : birthdays;

    return [...list].sort(
      (a, b) =>
        getDaysUntilBirthday(a.birth_month, a.birth_day) -
        getDaysUntilBirthday(b.birth_month, b.birth_day)
    );
  }, [birthdays, query]);

  if (!initializing && !user) {
    return (
      <div className="hero-canvas relative min-h-screen w-full overflow-x-clip text-[#0A0A0A] flex flex-col">
        <Navbar />
        <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-[460px] rounded-[28px] border-[1.5px] border-[#0A0A0A]/12 bg-white p-8 sm:p-10 text-center shadow-[0_18px_46px_rgba(10,10,10,0.06)]">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              Account &middot; Reminders
            </span>
            <h1 className="mt-4 text-[26px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
              Sign in to view reminders
            </h1>
            <p className="mt-2 text-[14px] font-medium text-[#525252] leading-relaxed">
              Log in to see your saved birthday passes, countdowns, and alerts.
            </p>
            <Link
              to="/login"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#F91001] px-7 py-3 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white hover:bg-[#0A0A0A] transition-colors"
            >
              <span>Login to Continue</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const [nextUp, ...restReminders] = sortedAndFiltered;

  return (
    <div className="hero-canvas relative min-h-screen w-full overflow-hidden text-[#0A0A0A] flex flex-col">
      {REMINDER_DOTS.map((dot, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`pointer-events-none hidden xl:block absolute rounded-full bg-[#F91001] ${dot.anim}`}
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

      {/* Faint Editorial Watermark matching Home / How It Works */}
      <span
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 font-display uppercase text-[#F91001]/[0.035] leading-none whitespace-nowrap select-none z-0"
        style={{ fontSize: "min(24vw, 34vh)", letterSpacing: "0.04em" }}
      >
        PASSES
      </span>

      <Navbar />

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 sm:px-10 pt-7 sm:pt-9 pb-16 flex flex-col gap-7">
        {/* Header Bar matching HowItWorksSection */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0A0A0A]/15 bg-white px-3.5 py-1 text-[11.5px] font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
              >
                <span aria-hidden="true">&larr;</span>
                <span>Home</span>
              </Link>

              <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                Saved Passes
              </span>
            </div>

            <h1 className="mt-3 text-[34px] sm:text-[46px] font-extrabold tracking-[-0.03em] leading-[1.05] text-[#0A0A0A]">
              My Birthday{" "}
              <span className="font-display font-normal uppercase tracking-[0.02em] text-[#F91001]">
                Reminders
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {birthdays.length > 0 && (
              <div className="relative">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by name or date..."
                  aria-label="Search saved reminders"
                  className="w-[220px] sm:w-[250px] border-b-[1.5px] border-[#0A0A0A]/25 bg-transparent px-1 py-2 text-[13.5px] font-semibold text-[#0A0A0A] placeholder:text-[#8a827b] focus:border-[#F91001] focus:outline-none transition-colors"
                />
              </div>
            )}

            <Link
              to="/date-fix"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 py-3 text-[12px] font-extrabold uppercase tracking-[0.04em] text-white whitespace-nowrap hover:bg-[#F91001] transition-colors"
            >
              <span>+ Add Birthday</span>
            </Link>
          </div>
        </header>

        {/* Inline Error Banner */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-[#F91001]/30 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13.5px] font-semibold text-[#c6281c]"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={loadReminders}
              className="rounded-full bg-[#F91001] px-4 py-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer hover:bg-[#0A0A0A] transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {loading && birthdays.length === 0 ? (
          <div className="rounded-[26px] border-[1.5px] border-[#0A0A0A]/10 bg-white/95 p-12 text-center text-[14px] font-semibold text-[#6E665F]">
            Loading your birthday passes...
          </div>
        ) : birthdays.length === 0 ? (
          <div className="rounded-[26px] bg-[#0A0A0A] p-10 sm:p-12 text-white shadow-[0_18px_40px_rgba(10,10,10,0.14)] flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative overflow-hidden">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-2 -bottom-7 font-display text-[150px] leading-none text-[#F91001]/20 select-none"
            >
              00
            </span>
            <div className="relative z-10 max-w-md">
              <span className="inline-flex items-center rounded-full bg-[#F91001] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.07em] text-white">
                Ready When You Are
              </span>
              <h2 className="mt-4 text-[26px] sm:text-[30px] font-extrabold tracking-[-0.02em]">
                No birthday passes saved yet
              </h2>
              <p className="mt-2 text-[14px] text-white/75 leading-relaxed">
                Pick a friend&apos;s birthday on the calendar, write a wish, and
                we&apos;ll lock in the yearly alert.
              </p>
            </div>
            <Link
              to="/date-fix"
              className="relative z-10 self-start sm:self-center inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] hover:bg-[#F91001] hover:text-white transition-colors"
            >
              <span>Pick a Date</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        ) : sortedAndFiltered.length === 0 ? (
          <div className="rounded-[26px] border-[1.5px] border-[#0A0A0A]/10 bg-white/95 p-10 text-center">
            <p className="text-[15px] font-bold text-[#0A0A0A]">
              No passes match &ldquo;{query}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-3 rounded-full border border-[#0A0A0A] px-5 py-1.5 text-[12px] font-extrabold uppercase tracking-[0.03em] text-[#0A0A0A] cursor-pointer hover:bg-[#0A0A0A] hover:text-white transition-colors"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Dark Featured "Next Up" Spotlight Card (matches Card 05 / Company Card) */}
            {nextUp && (
              <article className="relative overflow-hidden rounded-[26px] bg-[#0A0A0A] p-7 sm:p-9 text-white shadow-[0_18px_40px_rgba(10,10,10,0.14)]">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-3 -bottom-8 font-display text-[150px] sm:text-[185px] leading-none text-[#F91001]/20 select-none"
                >
                  {getPaddedDay(nextUp.birth_day)}
                </span>

                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
                  {/* Left: Oversized Date Stamp + Friend Name */}
                  <div className="lg:col-span-5 flex items-center gap-6">
                    <div className="shrink-0 rounded-[20px] border border-white/15 bg-[#161616] px-5 py-4 text-center min-w-[104px]">
                      <span className="block text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#F91001]">
                        {getShortMonth(nextUp.birth_month)}
                      </span>
                      <span className="block font-display text-[52px] leading-none text-white mt-0.5">
                        {getPaddedDay(nextUp.birth_day)}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F91001] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.07em] text-white">
                        Next Up &middot;{" "}
                        {formatCountdownLabel(
                          nextUp.birth_month,
                          nextUp.birth_day
                        )}
                      </span>
                      <h2 className="mt-2.5 text-[26px] sm:text-[32px] font-extrabold tracking-[-0.025em] leading-tight text-white break-words">
                        {nextUp.friend_name}
                      </h2>
                      <p className="mt-1 text-[13px] font-medium text-white/65">
                        {nextUp.relationship || "Best Friend"} &middot;{" "}
                        {getTimingLabel(nextUp.timing)}
                      </p>
                    </div>
                  </div>

                  {/* Right: Quote & Delivery + Actions */}
                  <div className="lg:col-span-7 flex flex-col justify-between gap-5 lg:border-l lg:border-white/12 lg:pl-8">
                    <div>
                      <p className="text-[16px] sm:text-[18px] font-bold leading-snug text-white/95 break-words">
                        &ldquo;
                        {(nextUp.message || "").trim() ||
                          `Happy Birthday ${nextUp.friend_name}! 🎂`}
                        &rdquo;
                      </p>
                      <p className="mt-2.5 text-[12.5px] font-medium text-white/60 break-all">
                        <span className="font-extrabold uppercase tracking-[0.06em] text-white/85">
                          {getReceiptChannelLabel(nextUp.channel)}
                        </span>{" "}
                        &rarr; {getReceiptRecipient(nextUp)} &middot;{" "}
                        {nextUp.repeat_yearly ? "Yearly" : "One-time"}
                      </p>
                    </div>

                    <CardActions
                      item={nextUp}
                      dark
                      isConfirming={confirmDeleteId === nextUp.id}
                      isDeleting={deletingId === nextUp.id}
                      onPrintPass={setSelectedPass}
                      onRequestDelete={setConfirmDeleteId}
                      onConfirmDelete={handleDelete}
                      onCancelDelete={() => setConfirmDeleteId(null)}
                    />
                  </div>
                </div>
              </article>
            )}

            {/* Remaining Passes Bento Grid (matching Card 01-04 Editorial Style) */}
            {restReminders.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                {restReminders.map((item) => (
                  <article
                    key={item.id}
                    className="group relative flex flex-col justify-between rounded-[26px] border-[1.5px] border-[#0A0A0A]/10 bg-white/95 p-6 sm:p-7 shadow-[0_14px_34px_rgba(10,10,10,0.04)] hover:border-[#0A0A0A] transition-all"
                  >
                    <div>
                      {/* Top Row: Giant Display Date + Countdown */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display text-[44px] leading-none text-[#F91001]">
                            {getPaddedDay(item.birth_day)}
                          </span>
                          <span className="text-[12px] font-extrabold uppercase tracking-[0.08em] text-[#0A0A0A]">
                            {getShortMonth(item.birth_month)}
                          </span>
                        </div>

                        <span className="rounded-full border border-[#0A0A0A]/15 bg-[#f8f6f3] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#0A0A0A]">
                          {formatCountdownLabel(item.birth_month, item.birth_day)}
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-[21px] font-extrabold tracking-[-0.02em] text-[#0A0A0A] break-words">
                        {item.friend_name}
                      </h3>
                      <p className="mt-0.5 text-[12px] font-semibold text-[#6E665F]">
                        {item.relationship || "Best Friend"} &middot;{" "}
                        {getTimingLabel(item.timing)} &middot;{" "}
                        {item.repeat_yearly ? "Yearly" : "One-time"}
                      </p>

                      {/* Clean Dashed Divider + Wish Quote (no nested box) */}
                      <div className="my-4 border-t border-dashed border-[#0A0A0A]/15 pt-3.5">
                        <p className="text-[13.5px] font-medium leading-relaxed text-[#262626] line-clamp-2 break-words">
                          &ldquo;
                          {(item.message || "").trim() ||
                            `Happy Birthday ${item.friend_name}! 🎂`}
                          &rdquo;
                        </p>
                      </div>

                      <p className="text-[12px] font-medium text-[#525252] break-all">
                        <strong className="font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A]">
                          {getReceiptChannelLabel(item.channel)}
                        </strong>{" "}
                        &middot; {getReceiptRecipient(item)}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#0A0A0A]/10">
                      <CardActions
                        item={item}
                        isConfirming={confirmDeleteId === item.id}
                        isDeleting={deletingId === item.id}
                        onPrintPass={setSelectedPass}
                        onRequestDelete={setConfirmDeleteId}
                        onConfirmDelete={handleDelete}
                        onCancelDelete={() => setConfirmDeleteId(null)}
                      />
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <ReceiptModal
        isOpen={Boolean(selectedPass)}
        onClose={() => setSelectedPass(null)}
        reminder={selectedPass}
        user={user}
        mode="pass"
      />
    </div>
  );
}

export default MyRemindersPage;
