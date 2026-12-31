import {
  MONTH_NAMES,
  WEEKDAY_INITIALS,
  getMonthCells,
  isDateSelectable,
  isLeapYear,
  isMonthPast,
} from "../utils/calendarUtils.js";

function MonthCalendarCard({
  year,
  monthIndex,
  selectedDate,
  today,
  tomorrow,
  savedDateKeys,
  onSelectDate,
}) {
  const month = monthIndex + 1;
  const monthName = MONTH_NAMES[monthIndex];
  const monthNum = String(month).padStart(2, "0");
  const cells = getMonthCells(year, monthIndex);
  const monthDisabled = isMonthPast(year, monthIndex, tomorrow);
  const hasSelectedDay = !monthDisabled && selectedDate?.month === month;
  const isCurrentMonth = today.year === year && today.month === month;
  const showLeapTag = month === 2 && isLeapYear(year);

  return (
    <article
      aria-disabled={monthDisabled || undefined}
      className={`group relative overflow-hidden rounded-[24px] bg-white px-4 pt-4 pb-3.5 transition-colors duration-150 ${
        monthDisabled
          ? "border-[1.5px] border-[#0A0A0A]/8 opacity-55 select-none"
          : hasSelectedDay
            ? "border-[2px] border-[#F91001] shadow-[0_12px_26px_rgba(249,16,1,0.12)]"
            : "border-[1.5px] border-[#0A0A0A]/12 shadow-[0_6px_18px_rgba(10,10,10,0.04)] hover:border-[#0A0A0A]"
      }`}
    >
      {/* Subtle Giant Ghost Month Number Watermark */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -right-2 -bottom-5 font-display text-[86px] leading-none select-none ${
          monthDisabled
            ? "text-[#0A0A0A]/[0.03]"
            : hasSelectedDay
              ? "text-[#F91001]/[0.09]"
              : "text-[#F91001]/[0.045]"
        }`}
      >
        {monthNum}
      </span>

      {/* Editorial Month Header */}
      <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`inline-flex h-8 min-w-[36px] items-center justify-center rounded-xl font-display text-[20px] leading-none px-1.5 transition-colors duration-150 ${
              monthDisabled
                ? "bg-[#EFEAE5] text-[#8a827b]"
                : hasSelectedDay
                  ? "bg-[#F91001] text-white"
                  : "bg-[#F6F1EC] text-[#F91001] group-hover:bg-[#0A0A0A] group-hover:text-white"
            }`}
          >
            {monthNum}
          </span>
          <h2
            className={`text-[14px] font-extrabold uppercase tracking-[0.04em] truncate ${
              monthDisabled
                ? "text-transparent [text-shadow:0_0_4px_rgba(10,10,10,0.45)]"
                : "text-[#0A0A0A]"
            }`}
          >
            {monthName}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {showLeapTag && !monthDisabled && (
            <span className="rounded-full bg-[#F91001]/10 px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.06em] text-[#F91001]">
              Leap
            </span>
          )}
          {monthDisabled ? (
            <span className="rounded-full bg-[#0A0A0A]/10 px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.06em] text-[#666666]">
              Past
            </span>
          ) : hasSelectedDay ? (
            <span className="rounded-full bg-[#F91001] px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.05em] text-white tabular-nums">
              Day {selectedDate.day}
            </span>
          ) : isCurrentMonth ? (
            <span className="rounded-full bg-[#0A0A0A] px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.06em] text-white">
              Now
            </span>
          ) : null}
        </div>
      </div>

      {/* Warm Cream Weekday Pill Strip */}
      <div
        className="relative z-10 grid grid-cols-7 rounded-full bg-[#F6F1EC] py-1 mb-2"
        aria-hidden="true"
      >
        {WEEKDAY_INITIALS.map((initial, idx) => (
          <span
            key={idx}
            className={`text-center text-[10px] font-extrabold tracking-[0.04em] ${
              monthDisabled
                ? "text-[#8a827b]/70"
                : idx === 0
                  ? "text-[#F91001]"
                  : "text-[#5C554F]"
            }`}
          >
            {initial}
          </span>
        ))}
      </div>

      {/* Day Cells (Fixed 6 rows; zero CSS filter layers for crisp 120fps hover) */}
      <div
        className="relative z-10 grid grid-cols-7 gap-y-1"
        role="group"
        aria-label={`${monthName} ${year}`}
      >
        {cells.map((cell, idx) => {
          if (cell.day === null) {
            return <span key={cell.key} className="h-[30px]" aria-hidden="true" />;
          }

          const isSunday = idx % 7 === 0;
          const selectable = isDateSelectable(year, month, cell.day, tomorrow);
          const isToday =
            today.year === year &&
            today.month === month &&
            today.day === cell.day;
          const isSelected =
            selectable &&
            selectedDate?.month === month &&
            selectedDate?.day === cell.day;
          const isSaved = Boolean(savedDateKeys?.has(cell.key));

          let dayClasses =
            "relative mx-auto flex h-[30px] w-[30px] items-center justify-center rounded-full text-[12px] tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F91001]/60 ";

          if (!selectable) {
            // Soft blurred look via text-shadow (avoids expensive per-button GPU filter layers)
            dayClasses +=
              "cursor-not-allowed font-semibold text-transparent [text-shadow:0_0_5px_rgba(92,85,79,0.55)] opacity-60 " +
              (isToday ? "ring-[1.5px] ring-[#0A0A0A]/35" : "");
          } else if (isSelected) {
            dayClasses +=
              "cursor-pointer bg-[#F91001] text-white font-extrabold shadow-[0_4px_12px_rgba(249,16,1,0.38)]";
          } else if (isSunday) {
            dayClasses +=
              "cursor-pointer text-[#C82319] font-bold transition-colors duration-100 hover:bg-[#F91001] hover:text-white";
          } else {
            dayClasses +=
              "cursor-pointer text-[#1A1A1A] font-bold transition-colors duration-100 hover:bg-[#0A0A0A] hover:text-white";
          }

          return (
            <button
              key={cell.key}
              type="button"
              disabled={!selectable}
              onClick={() => selectable && onSelectDate({ month, day: cell.day })}
              aria-label={`${monthName} ${cell.day}, ${year}${
                isToday ? " (Today — unavailable)" : !selectable ? " (Past — unavailable)" : ""
              }`}
              aria-pressed={isSelected}
              className={dayClasses}
            >
              <span>{cell.day}</span>
              {isSaved && selectable && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-[3px] h-[3.5px] w-[3.5px] rounded-full ${
                    isSelected ? "bg-white" : "bg-[#F91001]"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </article>
  );
}

export default MonthCalendarCard;
