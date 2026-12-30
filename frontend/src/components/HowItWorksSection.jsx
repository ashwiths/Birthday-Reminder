import { Link } from "react-router-dom";

const STEPS = [
  {
    number: "01",
    tag: "Account",
    title: "Login or Sign Up",
    description:
      "Create your free account with Email or Continue with Google to unlock 4 free birthday reminders.",
    action: "Go to Login",
    to: "/login",
  },
  {
    number: "02",
    tag: "Add Date",
    title: "Fix the Birthday Date",
    description:
      "Enter your friend's name, pick their birthday date, and choose when you want the reminder sent.",
    action: "Add a Date",
    to: "/date-fix",
  },
  {
    number: "03",
    tag: "Reminders",
    title: "Write Your Message",
    description:
      "Customize a warm birthday wish or short reminder note so every alert feels personal.",
    action: "Write Content",
    to: "/content",
  },
  {
    number: "04",
    tag: "Contact",
    title: "Add Email or WhatsApp",
    description:
      "Enter the email address or WhatsApp number where you want the birthday alert delivered.",
    action: "Add Contact",
    to: "/contact",
  },
];

const SECTION_DOTS = [
  { left: "4%", top: "19%", w: 11, h: 8, rotate: -28, anim: "confetti-dot-a", dur: "4.6s", delay: "-1.1s" },
  { left: "94%", top: "18%", w: 8, h: 8, rotate: 0, anim: "confetti-dot-b", dur: "4.2s", delay: "-2.3s" },
  { left: "92%", top: "82%", w: 12, h: 9, rotate: 32, anim: "confetti-dot-c", dur: "4.9s", delay: "-0.7s" },
  { left: "6%", top: "86%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-1.8s" },
];

function HowItWorksSection() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-title"
      className="hero-canvas relative min-h-screen w-full overflow-hidden border-t border-[#0A0A0A]/8 flex flex-col justify-between px-7 sm:px-10 pt-24 sm:pt-28 pb-16 sm:pb-20"
    >
      {/* Subtle Animated Red Confetti Accents */}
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

      {/* Faint Editorial Giant Background Wordmark */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display uppercase text-[#F91001]/[0.045] leading-none whitespace-nowrap select-none"
        style={{ fontSize: "min(30vw, 44vh)", letterSpacing: "0.04em" }}
      >
        STEPS
      </span>

      {/* Section Header */}
      <div className="relative z-10 max-w-6xl w-full mx-auto flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            How It Works
          </span>
          <h2
            id="how-it-works-title"
            className="mt-3 text-[34px] sm:text-[46px] font-extrabold tracking-[-0.03em] leading-[1.05] text-[#0A0A0A]"
          >
            How To Set Up &amp;{" "}
            <span className="font-display font-normal uppercase tracking-[0.015em] text-[#F91001]">
              Get It Done
            </span>
          </h2>
        </div>

        <p className="max-w-sm text-[13.5px] sm:text-[14.5px] font-medium text-[#3F3F3F] leading-relaxed">
          Follow these 4 quick steps to save a birthday. Our daily scheduler
          automatically sends your wish on time.
        </p>
      </div>

      {/* Steps Bento Grid */}
      <div className="relative z-10 max-w-6xl w-full mx-auto my-12 sm:my-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {STEPS.map((step) => (
          <Link
            key={step.number}
            to={step.to}
            className="group relative flex flex-col justify-between rounded-[26px] border-[1.5px] border-[#0A0A0A]/10 bg-white/95 p-6 sm:p-7 shadow-[0_14px_34px_rgba(10,10,10,0.04)] hover:border-[#0A0A0A] hover:-translate-y-0.5 transition-all"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <span className="font-display text-[44px] leading-none text-[#F91001]">
                  {step.number}
                </span>
                <span className="rounded-full border border-[#0A0A0A]/15 bg-[#f8f6f3] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.06em] text-[#0A0A0A]">
                  {step.tag}
                </span>
              </div>

              <h3 className="mt-4 text-[19px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
                {step.title}
              </h3>
              <p className="mt-2 text-[13.5px] font-medium leading-relaxed text-[#525252]">
                {step.description}
              </p>
            </div>

            <span className="mt-5 inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] group-hover:text-[#F91001] transition-colors">
              <span>{step.action}</span>
              <span
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1"
              >
                &rarr;
              </span>
            </span>
          </Link>
        ))}

        {/* Feature Summary Card: How It Gets Done Automatically */}
        <div className="lg:col-span-2 relative overflow-hidden flex flex-col justify-between rounded-[26px] bg-[#0A0A0A] p-6 sm:p-8 text-white shadow-[0_18px_40px_rgba(10,10,10,0.14)]">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-4 -bottom-8 font-display text-[150px] leading-none text-[#F91001]/20 select-none"
          >
            05
          </span>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="max-w-lg">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.07em] text-white">
                Done Automatically
              </span>
              <h3 className="mt-4 text-[24px] sm:text-[28px] font-extrabold tracking-[-0.02em] leading-tight">
                Sit Back — We Send It On Time
              </h3>
              <p className="mt-2.5 text-[14px] font-medium leading-relaxed text-white/75">
                Once saved, our daily scheduler checks your upcoming dates every
                morning and delivers your birthday message automatically via{" "}
                <strong className="font-bold text-white">Email</strong> or{" "}
                <strong className="font-bold text-white">WhatsApp</strong>.
              </p>
            </div>

            <div className="shrink-0 rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-left sm:text-right">
              <div className="font-display text-[30px] leading-none text-[#F91001]">
                4 FREE
              </div>
              <div className="mt-1 text-[11px] font-bold uppercase tracking-[0.05em] text-white/75">
                Reminders Included
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/date-fix"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] hover:bg-[#F91001] hover:text-white transition-colors"
            >
              <span>Add First Birthday</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
            <Link
              to="/payment"
              className="inline-flex items-center rounded-full border-[1.5px] border-white/30 px-5 py-2.5 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white hover:border-white transition-colors"
            >
              View Pricing
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Bar Echoing Page 1 */}
      <div className="relative z-10 max-w-6xl w-full mx-auto flex flex-wrap items-end justify-between gap-4 pt-6">
        <div>
          <p className="text-[18px] sm:text-[21px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
            Ready to celebrate?
          </p>
          <p className="mt-0.5 text-[13px] font-medium text-[#3F3F3F]">
            Start free with 4 reminders — upgrade anytime after that.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/date-fix"
            className="inline-flex items-center gap-2 rounded-full bg-[#0A0A0A] px-6 py-3 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white whitespace-nowrap hover:bg-[#F91001] transition-colors"
          >
            <span>Add Birthday</span>
            <span aria-hidden="true">&rarr;</span>
          </Link>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            title="Back to top"
            className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border-[1.5px] border-[#0A0A0A] text-[#0A0A0A] cursor-pointer hover:bg-[#0A0A0A] hover:text-white transition-colors"
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 19V5" />
              <path d="m6 11 6-6 6 6" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
