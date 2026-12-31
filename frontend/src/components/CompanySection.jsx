import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const QUOTES = [
  {
    text: "Every birthday remembered is a small moment that keeps the people you love closer.",
    label: "AAA isolutions Product Philosophy",
  },
  {
    text: "Good design isn't about how much you can add, but how gracefully the tool remembers for you.",
    label: "AAA isolutions Design Principle",
  },
  {
    text: "Thoughtful software runs quietly in the background and shows up on the days that matter most.",
    label: "AAA isolutions Engineering",
  },
  {
    text: "Write the wish once — we make sure it reaches your friend right on time, every single year.",
    label: "Birthday Reminder Promise",
  },
  {
    text: "Built to feel effortless, warm, and personal — never cluttered, never forgotten.",
    label: "AAA isolutions Studio",
  },
];

const HIGHLIGHTS = [
  "Independent Utility",
  "Zero Third-Party Trackers",
  "1 Free Reminder",
];

const SECTION_DOTS = [
  { left: "5%", top: "20%", w: 10, h: 8, rotate: -22, anim: "confetti-dot-a", dur: "4.5s", delay: "-1.3s" },
  { left: "93%", top: "22%", w: 8, h: 8, rotate: 0, anim: "confetti-dot-b", dur: "4.1s", delay: "-0.6s" },
  { left: "8%", top: "78%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-c", dur: "5.0s", delay: "-2.1s" },
  { left: "91%", top: "76%", w: 12, h: 9, rotate: 30, anim: "confetti-dot-a", dur: "4.7s", delay: "-1.7s" },
];

function CompanySection() {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setQuoteIdx((prev) => (prev + 1) % QUOTES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [paused]);

  const currentQuote = QUOTES[quoteIdx];

  const handlePrev = () => {
    setQuoteIdx((prev) => (prev - 1 + QUOTES.length) % QUOTES.length);
  };

  const handleNext = () => {
    setQuoteIdx((prev) => (prev + 1) % QUOTES.length);
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section
      id="company"
      aria-labelledby="company-heading"
      className="hero-canvas relative min-h-screen w-full overflow-hidden border-t border-[#0A0A0A]/8 flex flex-col justify-between px-7 sm:px-10 pt-24 sm:pt-28 pb-12 sm:pb-14"
    >
      {/* Subtle Animated Red Confetti Dots */}
      {SECTION_DOTS.map((dot, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className={`pointer-events-none absolute rounded-full bg-[#F91001] ${dot.anim}`}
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

      {/* Faint Editorial Watermark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display uppercase text-[#F91001]/[0.04] leading-none whitespace-nowrap select-none"
        style={{ fontSize: "min(28vw, 42vh)", letterSpacing: "0.04em" }}
      >
        STUDIO
      </span>

      {/* Top Section Label */}
      <div className="relative z-10 max-w-6xl w-full mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            Our Company
          </span>
          <h2
            id="company-heading"
            className="mt-3 text-[32px] sm:text-[44px] font-extrabold tracking-[-0.03em] leading-[1.06] text-[#0A0A0A]"
          >
            Built With Care By{" "}
            <span className="font-display font-normal uppercase tracking-[0.015em] text-[#F91001]">
              AAA isolutions
            </span>
          </h2>
        </div>

        <p className="max-w-sm text-[13.5px] sm:text-[14px] font-medium text-[#3F3F3F] leading-relaxed">
          Crafted to keep your celebrations thoughtful, reliable, and completely
          stress-free.
        </p>
      </div>

      {/* Main Company Card (2-Column Dark Editorial Split) */}
      <div
        className="relative z-10 max-w-6xl w-full mx-auto my-12 sm:my-14"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="relative overflow-hidden rounded-[26px] bg-[#0A0A0A] p-7 sm:p-10 text-white shadow-[0_18px_40px_rgba(10,10,10,0.14)]">
          {/* Faint Giant Red Watermark matching Card 05 */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-3 -bottom-9 font-display text-[155px] sm:text-[185px] leading-none text-[#F91001]/20 select-none"
          >
            AAA
          </span>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Studio Identity */}
            <div className="lg:col-span-6 flex flex-col">
              <span className="w-fit inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.07em] text-white">
                Conceived &amp; Engineered By
              </span>

              <a
                href="https://www.savee.space/"
                target="_blank"
                rel="noopener noreferrer"
                title="Visit AAA isolutions (savee.space)"
                className="group mt-4 inline-flex items-baseline gap-2.5 flex-wrap w-fit"
              >
                <span className="font-logo text-[28px] sm:text-[36px] font-black tracking-[-0.02em] leading-none text-white group-hover:text-[#F91001] transition-colors">
                  AAA isolutions
                </span>
                <span
                  aria-hidden="true"
                  className="inline-block h-[9px] w-[9px] rounded-[2px] bg-[#F91001] shrink-0"
                />
                <span
                  aria-hidden="true"
                  className="text-[18px] font-bold text-white/60 leading-none transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F91001]"
                >
                  &#8599;
                </span>
              </a>

              <p className="mt-3.5 max-w-md text-[14px] font-medium leading-relaxed text-white/75">
                A modern digital engineering and product studio crafting{" "}
                <strong className="font-bold text-white">
                  purposeful software
                </strong>
                , seamless web experiences, and{" "}
                <strong className="font-bold text-white">
                  minimalist everyday utilities
                </strong>
                .
              </p>

              {/* Feature Pills */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {HIGHLIGHTS.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-[11.5px] font-semibold text-white/90 whitespace-nowrap"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#F91001"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    <span>{item}</span>
                  </span>
                ))}
              </div>

              {/* Action Pills matching Card 05 */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="https://www.savee.space/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] hover:bg-[#F91001] hover:text-white transition-colors"
                >
                  <span>Visit Studio</span>
                  <span aria-hidden="true">&#8599;</span>
                </a>
                <Link
                  to="/date-fix"
                  className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-white/30 px-5 py-2.5 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white hover:border-white transition-colors"
                >
                  <span>Add Birthday</span>
                  <span aria-hidden="true">&rarr;</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Auto-Changing Quotes in Card 05 Glass Panel */}
            <div className="lg:col-span-6 rounded-2xl border border-white/15 bg-white/8 p-6 sm:p-7 flex flex-col justify-between min-h-[210px] backdrop-blur-[2px]">
              <div key={quoteIdx} className="animate-quote-in">
                <blockquote className="text-[20px] sm:text-[23px] font-bold italic leading-[1.35] tracking-[-0.015em] text-white">
                  &ldquo;{currentQuote.text}&rdquo;
                </blockquote>

                <div className="mt-4 flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-[7px] w-[7px] rounded-full bg-[#F91001] shrink-0"
                  />
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-white/70">
                    {currentQuote.label}
                  </span>
                </div>
              </div>

              {/* Quote Controls: Pill Dots + Prev/Next */}
              <div className="mt-6 flex items-center justify-between gap-4">
                <div
                  className="flex items-center gap-2"
                  role="tablist"
                  aria-label="Company quotes"
                >
                  {QUOTES.map((_, idx) => {
                    const active = idx === quoteIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`Quote ${idx + 1}`}
                        onClick={() => setQuoteIdx(idx)}
                        className={
                          active
                            ? "h-[8px] w-[22px] rounded-full bg-[#F91001] cursor-pointer transition-all"
                            : "h-[8px] w-[14px] rounded-full bg-white/25 cursor-pointer hover:bg-white/50 transition-all"
                        }
                      />
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous quote"
                    className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border-[1.5px] border-white/30 text-white cursor-pointer hover:bg-white hover:text-[#0A0A0A] hover:border-white transition-colors"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M19 12H5" />
                      <path d="m11 6-6 6 6 6" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next quote"
                    className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-full border-[1.5px] border-white/30 text-white cursor-pointer hover:bg-white hover:text-[#0A0A0A] hover:border-white transition-colors"
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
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
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer Bar */}
      <footer className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#0A0A0A]/10">
        <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-bold text-[#0A0A0A]">
          <span className="h-[6px] w-[6px] rounded-full bg-[#F91001]" />
          <a
            href="https://www.savee.space/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#F91001] transition-colors"
          >
            &copy; 2026 AAA isolutions
          </a>
          <span className="text-[#0A0A0A]/35">&middot;</span>
          <span className="font-medium text-[#525252]">Birthday Reminder</span>
          <span className="text-[#0A0A0A]/35">&middot;</span>
          <a
            href="https://ashil.space"
            target="_blank"
            rel="noopener noreferrer"
            title="Visit ashil.space"
            className="group font-medium text-[#525252] hover:text-[#F91001] transition-colors"
          >
            Developed by{" "}
            <span className="font-bold text-[#0A0A0A] group-hover:text-[#F91001] transition-colors">
              INFANT ASHIL A
            </span>
          </a>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A]">
          <Link to="/" className="hover:text-[#F91001] transition-colors">
            Home
          </Link>
          <Link to="/date-fix" className="hover:text-[#F91001] transition-colors">
            Add Date
          </Link>
          <Link to="/content" className="hover:text-[#F91001] transition-colors">
            Reminders
          </Link>
          <Link to="/contact" className="hover:text-[#F91001] transition-colors">
            Contact
          </Link>
          <Link to="/payment" className="hover:text-[#F91001] transition-colors">
            Pricing
          </Link>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            title="Back to top"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-full border-[1.5px] border-[#0A0A0A] text-[#0A0A0A] cursor-pointer hover:bg-[#0A0A0A] hover:text-white transition-colors"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 19V5" />
              <path d="m6 11 6-6 6 6" />
            </svg>
          </button>
        </nav>
      </footer>
    </section>
  );
}

export default CompanySection;
