import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import WishPreviewCard from "../components/WishPreviewCard.jsx";
import { formatBirthdayLabel, parseInitialDate } from "../utils/calendarUtils.js";
import {
  MAX_MESSAGE_LENGTH,
  RELATIONSHIPS,
  TEMPLATES_BY_VIBE,
  TIMING_OPTIONS,
  loadDraft,
  personalizeTemplate,
  saveDraft,
} from "../utils/wishTemplates.js";

const QUICK_EMOJIS = ["🎂", "🎉", "🥳", "❤️", "✨", "😂"];

const SIDE_DOTS = [
  // Left margin
  { left: "1.6%", top: "24%", w: 11, h: 8, rotate: -26, anim: "confetti-dot-a", dur: "4.4s", delay: "-1.0s" },
  { left: "2.8%", top: "54%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-2.2s" },
  { left: "1.8%", top: "80%", w: 10, h: 8, rotate: 24, anim: "confetti-dot-c", dur: "4.8s", delay: "-0.7s" },
  // Right margin
  { left: "97%", top: "22%", w: 9, h: 9, rotate: 0, anim: "confetti-dot-b", dur: "4.2s", delay: "-1.6s" },
  { left: "96%", top: "56%", w: 12, h: 8, rotate: -40, anim: "confetti-dot-c", dur: "4.9s", delay: "-2.5s" },
  { left: "97.2%", top: "82%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-a", dur: "4.1s", delay: "-0.4s" },
];

function ContentPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const textareaRef = useRef(null);

  const initialDraft = useMemo(() => loadDraft(), []);
  const urlOrStateDate = useMemo(
    () => parseInitialDate(searchParams, location.state),
    [searchParams, location.state]
  );

  const selectedDate = useMemo(() => {
    if (urlOrStateDate) return urlOrStateDate;
    if (
      initialDraft &&
      Number.isInteger(initialDraft.month) &&
      Number.isInteger(initialDraft.day)
    ) {
      return { month: initialDraft.month, day: initialDraft.day };
    }
    return null;
  }, [urlOrStateDate, initialDraft]);

  const formattedDate = selectedDate
    ? formatBirthdayLabel(selectedDate.month, selectedDate.day)
    : "";

  const [friendName, setFriendName] = useState(initialDraft?.friendName || "");
  const [relationship, setRelationship] = useState(
    RELATIONSHIPS.includes(initialDraft?.relationship)
      ? initialDraft.relationship
      : "Best Friend"
  );
  const [message, setMessage] = useState(initialDraft?.message || "");
  const [timing, setTiming] = useState(
    TIMING_OPTIONS.some((t) => t.id === initialDraft?.timing)
      ? initialDraft.timing
      : "on_day"
  );
  const [repeatYearly, setRepeatYearly] = useState(
    typeof initialDraft?.repeatYearly === "boolean"
      ? initialDraft.repeatYearly
      : true
  );
  const [ideaIdx, setIdeaIdx] = useState(0);
  const [error, setError] = useState("");

  const vibeTemplates = TEMPLATES_BY_VIBE[relationship] || [];

  useEffect(() => {
    saveDraft({
      friendName,
      relationship,
      message,
      timing,
      repeatYearly,
      month: selectedDate?.month ?? null,
      day: selectedDate?.day ?? null,
    });
  }, [friendName, relationship, message, timing, repeatYearly, selectedDate]);

  const handleInsertEmoji = (emoji) => {
    setError("");
    const el = textareaRef.current;
    if (!el) {
      setMessage((prev) => (prev + emoji).slice(0, MAX_MESSAGE_LENGTH));
      return;
    }
    const start = el.selectionStart ?? message.length;
    const end = el.selectionEnd ?? message.length;
    setMessage(
      (message.slice(0, start) + emoji + message.slice(end)).slice(
        0,
        MAX_MESSAGE_LENGTH
      )
    );
    const nextCursor = Math.min(start + emoji.length, MAX_MESSAGE_LENGTH);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(nextCursor, nextCursor);
    });
  };

  const handleNextIdea = () => {
    if (!vibeTemplates.length) return;
    setError("");
    const tpl = vibeTemplates[ideaIdx % vibeTemplates.length];
    setIdeaIdx((prev) => prev + 1);
    setMessage(personalizeTemplate(tpl.text, friendName).slice(0, MAX_MESSAGE_LENGTH));
    textareaRef.current?.focus();
  };

  const handleContinue = () => {
    setError("");
    if (!selectedDate) {
      setError("Pick a birthday date first.");
      return;
    }
    if (!friendName.trim()) {
      setError("Enter a name.");
      return;
    }
    if (!message.trim()) {
      setError("Write a message or tap Idea.");
      return;
    }

    navigate(`/contact?month=${selectedDate.month}&day=${selectedDate.day}`, {
      state: {
        month: selectedDate.month,
        day: selectedDate.day,
        formattedDate,
        friendName: friendName.trim(),
        relationship,
        message: message.trim(),
        timing,
        repeatYearly,
      },
    });
  };

  const changeDateLink = selectedDate
    ? `/date-fix?month=${selectedDate.month}&day=${selectedDate.day}`
    : "/date-fix";

  return (
    <div className="hero-canvas relative min-h-screen w-full overflow-x-clip text-[#0A0A0A] flex flex-col">
      {/* Subtle Animated Red Confetti Dots in Side Margins */}
      {SIDE_DOTS.map((dot, idx) => (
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

      <Navbar />

      <main className="relative z-10 flex-1 w-full max-w-[1200px] mx-auto px-6 sm:px-9 pt-5 pb-6 flex flex-col justify-center">
        {/* Clean Minimal Header */}
        <header className="flex flex-wrap items-end justify-between gap-4 pb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <Link
                to={changeDateLink}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0A0A0A]/15 bg-white px-3.5 py-1 text-[11.5px] font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
              >
                <span aria-hidden="true">&larr;</span>
                <span>Back</span>
              </Link>

              <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                Step 4
              </span>
            </div>
            <h1 className="mt-2.5 text-[32px] sm:text-[44px] font-extrabold tracking-[-0.03em] leading-none text-[#0A0A0A]">
              Write Your{" "}
              <span className="font-display font-normal uppercase tracking-[0.02em] text-[#F91001]">
                Wish
              </span>
            </h1>
          </div>

          {selectedDate ? (
            <Link
              to={changeDateLink}
              className="inline-flex items-center gap-2 rounded-full border border-[#0A0A0A]/15 bg-white px-4.5 py-2 text-[13.5px] font-bold text-[#0A0A0A] hover:border-[#F91001] transition-colors"
            >
              <span aria-hidden="true">📅</span>
              <span>{formattedDate}</span>
              <span className="text-[11.5px] font-extrabold text-[#F91001]">
                Edit
              </span>
            </Link>
          ) : (
            <Link
              to="/date-fix"
              className="inline-flex items-center gap-2 rounded-full border border-dashed border-[#F91001]/60 bg-white px-4.5 py-2 text-[13px] font-bold text-[#F91001] hover:bg-[#F91001] hover:text-white transition-colors"
            >
              Pick date &rarr;
            </Link>
          )}
        </header>

        {/* Inline Error */}
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-full bg-[#F91001]/10 px-4 py-2 text-[12.5px] font-bold text-[#C82319] w-fit"
          >
            {error}
          </p>
        )}

        {/* Calm Spacious 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: Only Essentials */}
          <section className="lg:col-span-7 space-y-6">
            {/* Name */}
            <input
              id="friend-name"
              type="text"
              maxLength={60}
              aria-label="Friend's name"
              value={friendName}
              onChange={(e) => {
                setFriendName(e.target.value);
                setError("");
              }}
              placeholder="Friend's name"
              className="w-full border-0 border-b-[2px] border-[#0A0A0A]/20 bg-transparent pb-2.5 text-[26px] sm:text-[31px] font-extrabold tracking-[-0.02em] text-[#0A0A0A] placeholder:text-[#0A0A0A]/25 focus:border-[#F91001] focus:outline-none transition-colors"
            />

            {/* Vibe Pills */}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Vibe">
              {RELATIONSHIPS.map((vibe) => {
                const active = relationship === vibe;
                return (
                  <button
                    key={vibe}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setRelationship(vibe);
                      setIdeaIdx(0);
                    }}
                    className={`rounded-full border px-4 py-1.5 text-[12.5px] font-bold cursor-pointer transition-colors ${
                      active
                        ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                        : "border-[#0A0A0A]/15 text-[#525252] hover:border-[#0A0A0A] hover:text-[#0A0A0A]"
                    }`}
                  >
                    {vibe}
                  </button>
                );
              })}
            </div>

            {/* Clean Message Box */}
            <div className="overflow-hidden rounded-[24px] border border-[#0A0A0A]/12 bg-white shadow-[0_12px_30px_rgba(10,10,10,0.05)]">
              <div className="flex items-center justify-end gap-3.5 px-5 pt-3.5">
                <button
                  type="button"
                  onClick={handleNextIdea}
                  className="text-[12px] font-extrabold text-[#F91001] hover:underline cursor-pointer"
                >
                  ✦ Idea
                </button>
                {message && (
                  <button
                    type="button"
                    onClick={() => setMessage("")}
                    className="text-[12px] font-bold text-[#9c948d] hover:text-[#0A0A0A] cursor-pointer transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>

              <textarea
                ref={textareaRef}
                id="wish-message"
                rows={5}
                maxLength={MAX_MESSAGE_LENGTH}
                aria-label="Birthday message"
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setError("");
                }}
                placeholder="Write a birthday wish..."
                className="w-full resize-none border-0 bg-transparent px-5 pt-2 pb-4 text-[15.5px] font-medium leading-[1.65] text-[#1A1A1A] placeholder:text-[#a8a098] focus:outline-none"
              />

              <div className="flex items-center justify-between border-t border-[#0A0A0A]/8 bg-[#FAF7F4] px-4 py-2">
                <div className="flex items-center gap-0.5" role="group" aria-label="Emojis">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => handleInsertEmoji(emoji)}
                      aria-label={`Insert ${emoji}`}
                      className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full text-[17px] cursor-pointer hover:bg-[#0A0A0A]/8 transition-colors"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <span className="text-[11.5px] font-bold tabular-nums text-[#8a827b]">
                  {message.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
            </div>

            {/* Compact Timing + Repeat Row */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Alert timing">
                  {TIMING_OPTIONS.map((opt) => {
                    const active = timing === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTiming(opt.id)}
                        className={`rounded-full px-3.5 py-1.5 text-[12px] font-bold cursor-pointer transition-colors ${
                          active
                            ? "bg-[#F91001] text-white"
                            : "bg-white border border-[#0A0A0A]/12 text-[#525252] hover:border-[#0A0A0A]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={repeatYearly}
                  onClick={() => setRepeatYearly((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-[12.5px] font-bold text-[#0A0A0A] cursor-pointer"
                >
                  <span className="text-[#525252]">Yearly</span>
                  <span
                    className={`relative inline-flex h-6 w-10 items-center rounded-full transition-colors ${
                      repeatYearly ? "bg-[#F91001]" : "bg-[#0A0A0A]/20"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        repeatYearly ? "translate-x-5" : "translate-x-1"
                      }`}
                    />
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT: Calm Live Preview + Next */}
          <section className="lg:col-span-5 flex flex-col gap-5">
            <WishPreviewCard
              formattedDate={formattedDate}
              friendName={friendName}
              message={message}
              timing={timing}
              repeatYearly={repeatYearly}
            />

            <button
              type="button"
              onClick={handleContinue}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F91001] px-7 py-3.5 text-[13.5px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer shadow-[0_10px_24px_rgba(249,16,1,0.2)] hover:bg-[#0A0A0A] transition-colors"
            >
              <span>Next</span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </section>
        </div>

        {/* Bottom Delivery Window Note */}
        <p className="pt-6 text-center text-[12.5px] font-medium text-[#737373]">
          Your message will be delivered between{" "}
          <span className="font-bold text-[#0A0A0A]">12:00 AM</span> and{" "}
          <span className="font-bold text-[#0A0A0A]">12:00 PM</span> &mdash;
          just copy and paste the message to that person.
        </p>
      </main>
    </div>
  );
}

export default ContentPage;
