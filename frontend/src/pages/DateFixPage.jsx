import { useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import MonthCalendarCard from "../components/MonthCalendarCard.jsx";
import {
  formatBirthdayLabel,
  getNextLeapYear,
  getTomorrow,
  isDateSelectable,
  isLeapYear,
  parseInitialDate,
  toDateKey,
} from "../utils/calendarUtils.js";

const PAGE_DOTS = [
  { left: "2.2%", top: "19%", w: 10, h: 8, rotate: -26, anim: "confetti-dot-a", dur: "4.4s", delay: "-1.1s" },
  { left: "96.5%", top: "24%", w: 8, h: 8, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-2.0s" },
  { left: "1.8%", top: "68%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-c", dur: "5.0s", delay: "-0.7s" },
  { left: "96%", top: "78%", w: 11, h: 8, rotate: 28, anim: "confetti-dot-a", dur: "4.7s", delay: "-1.6s" },
];

function DateFixPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const today = useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
    };
  }, []);

  const tomorrow = useMemo(() => getTomorrow(), []);
  const minYear = tomorrow.year;

  const [selectedYear, setSelectedYear] = useState(minYear);
  const [selectedDate, setSelectedDate] = useState(() => {
    const parsed = parseInitialDate(searchParams, location.state);
    if (!parsed) return null;
    return isDateSelectable(minYear, parsed.month, parsed.day, tomorrow)
      ? parsed
      : null;
  });

  // Ready for future backend integration: pass saved birthday dates (e.g. [{ month: 2, day: 19 }])
  // to render subtle red dots beneath saved days across the 12-month grid.
  const [savedDates] = useState([]);
  const savedDateKeys = useMemo(
    () => new Set(savedDates.map((d) => toDateKey(d.month, d.day))),
    [savedDates]
  );

  const leapYearActive = isLeapYear(selectedYear);
  const nextLeapYear = getNextLeapYear(Math.max(selectedYear, minYear));
  const atMinYear = selectedYear <= minYear;

  const formattedDate = selectedDate
    ? formatBirthdayLabel(selectedDate.month, selectedDate.day)
    : "";

  const isLeapDaySelected =
    selectedDate?.month === 2 && selectedDate?.day === 29;

  const handleSelectDate = (dateObj) => {
    if (!isDateSelectable(selectedYear, dateObj.month, dateObj.day, tomorrow)) {
      return;
    }
    setSelectedDate(dateObj);
  };

  const handlePrevYear = () => {
    setSelectedYear((y) => Math.max(minYear, y - 1));
  };

  const handleToggleLeapYear = () => {
    if (leapYearActive) {
      setSelectedYear(minYear === selectedYear ? selectedYear + 1 : minYear);
    } else {
      setSelectedYear(nextLeapYear);
    }
  };

  const handleContinue = () => {
    if (!selectedDate) return;
    if (!isDateSelectable(selectedYear, selectedDate.month, selectedDate.day, tomorrow)) {
      return;
    }
    navigate(
      `/content?month=${selectedDate.month}&day=${selectedDate.day}`,
      {
        state: {
          month: selectedDate.month,
          day: selectedDate.day,
          formattedDate,
        },
      }
    );
  };

  return (
    <div className="hero-canvas relative min-h-screen w-full overflow-x-clip text-[#0A0A0A] flex flex-col">
      {/* Subtle Decorative Red Dots (non-fixed to avoid full-screen repaint on hover/scroll) */}
      {PAGE_DOTS.map((dot, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full bg-[#F91001] z-0"
          style={{
            left: dot.left,
            top: dot.top,
            width: `${dot.w}px`,
            height: `${dot.h}px`,
            transform: `rotate(${dot.rotate}deg)`,
          }}
        />
      ))}

      {/* Giant Faint Year Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2 font-display text-[#F91001]/[0.04] leading-none whitespace-nowrap select-none z-0 tabular-nums"
        style={{ fontSize: "min(34vw, 48vh)", letterSpacing: "0.02em" }}
      >
        {selectedYear}
      </span>

      <Navbar />

      <main className="relative z-10 flex-1 w-full max-w-[1380px] mx-auto px-5 sm:px-8 pt-6 sm:pt-8 pb-12 flex flex-col">
        {/* Editorial Top Header Bar */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              Step 3 &middot; Date Fix
            </span>

            <h1 className="mt-2.5 text-[28px] sm:text-[38px] font-extrabold tracking-[-0.03em] leading-[1.06] text-[#0A0A0A]">
              Pick a Birthday{" "}
              <span className="font-display font-normal uppercase tracking-[0.02em] text-[#F91001]">
                Date
              </span>
            </h1>

            <p className="mt-1.5 text-[13.5px] sm:text-[14.5px] font-medium text-[#525252]">
              Only upcoming dates starting from tomorrow (
              <strong className="font-bold text-[#0A0A0A]">
                {formatBirthdayLabel(tomorrow.month, tomorrow.day)}, {tomorrow.year}
              </strong>
              ) can be selected.
            </p>
          </div>

          {/* Right Controls: Legend + Leap-Year Toggle + Bold Black Year Pill */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:flex items-center gap-3.5 mr-1 rounded-full border border-[#0A0A0A]/10 bg-white px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.04em] text-[#525252]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#8a827b]/35" />
                Past / Today
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#F91001]" />
                Selected
              </span>
            </div>

            <button
              type="button"
              onClick={handleToggleLeapYear}
              title={
                leapYearActive
                  ? "Feb 29 is available on this calendar"
                  : `Jump to ${nextLeapYear} to pick Feb 29`
              }
              className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-4 py-2 text-[11.5px] font-extrabold uppercase tracking-[0.04em] cursor-pointer whitespace-nowrap transition-colors ${
                leapYearActive
                  ? "border-[#F91001] bg-[#F91001]/10 text-[#F91001]"
                  : "border-[#0A0A0A]/15 bg-white/90 text-[#0A0A0A] hover:border-[#0A0A0A]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  leapYearActive ? "bg-[#F91001]" : "bg-[#0A0A0A]/40"
                }`}
              />
              {leapYearActive
                ? "Leap Year · Feb 29"
                : `Feb 29? ${nextLeapYear}`}
            </button>

            {/* Bold Black Year Switcher Pill */}
            <div
              className="inline-flex items-center gap-1 rounded-full bg-[#0A0A0A] p-1 text-white shadow-[0_10px_24px_rgba(10,10,10,0.18)]"
              role="group"
              aria-label="Select calendar year"
            >
              <button
                type="button"
                disabled={atMinYear}
                onClick={handlePrevYear}
                aria-label="Previous year"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-white transition-colors ${
                  atMinYear
                    ? "opacity-30 cursor-not-allowed"
                    : "cursor-pointer hover:bg-[#F91001]"
                }`}
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M19 12H5" />
                  <path d="m11 6-6 6 6 6" />
                </svg>
              </button>

              <span className="min-w-[60px] text-center font-display text-[19px] tracking-[0.04em] leading-none tabular-nums text-white">
                {selectedYear}
              </span>

              <button
                type="button"
                onClick={() => setSelectedYear((y) => y + 1)}
                aria-label="Next year"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white cursor-pointer hover:bg-[#F91001] transition-colors"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* Top Selected Date Confirmation Bar (light card style matching the calendar) */}
        {selectedDate && (
          <div
            role="region"
            aria-label="Selected birthday confirmation"
            className="animate-bar-rise mb-5 w-full rounded-full border-[1.5px] border-[#F91001]/35 bg-white pl-5 pr-2 py-2 sm:pl-6 sm:pr-2.5 sm:py-2.5 text-[#0A0A0A] shadow-[0_10px_28px_rgba(249,16,1,0.08)] flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[#F91001] shrink-0"
              />
              <span className="text-[13.5px] sm:text-[15px] font-extrabold text-[#0A0A0A] truncate">
                Selected:{" "}
                <span className="text-[#F91001]">{formattedDate}</span>
                {isLeapDaySelected && (
                  <span className="hidden sm:inline text-[11.5px] font-bold text-[#737373]">
                    {" "}
                    (Leap Day)
                  </span>
                )}
              </span>

              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="shrink-0 rounded-full border border-[#0A0A0A]/12 bg-[#F6F1EC] px-3 py-1 text-[11.5px] font-bold text-[#525252] hover:border-[#0A0A0A] hover:text-[#0A0A0A] cursor-pointer transition-colors"
              >
                Clear
              </button>
            </div>

            <button
              type="button"
              onClick={handleContinue}
              className="shrink-0 inline-flex items-center gap-2 rounded-full bg-[#F91001] px-4 sm:px-6 py-2.5 sm:py-3 text-[11.5px] sm:text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer whitespace-nowrap hover:bg-[#0A0A0A] transition-colors"
            >
              <span className="hidden sm:inline">
                Next: Add Reminder Content
              </span>
              <span className="sm:hidden">Next</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        )}

        {/* Full 12-Month Calendar Grid */}
        <section
          aria-label={`${selectedYear} full year calendar`}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5"
        >
          {Array.from({ length: 12 }).map((_, monthIndex) => (
            <MonthCalendarCard
              key={`${selectedYear}-${monthIndex}`}
              year={selectedYear}
              monthIndex={monthIndex}
              selectedDate={selectedDate}
              today={today}
              tomorrow={tomorrow}
              savedDateKeys={savedDateKeys}
              onSelectDate={handleSelectDate}
            />
          ))}
        </section>
      </main>
    </div>
  );
}

export default DateFixPage;
