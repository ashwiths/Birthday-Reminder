import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import HowItWorksSection from "../components/HowItWorksSection.jsx";
import PricingSection from "../components/PricingSection.jsx";
import CompanySection from "../components/CompanySection.jsx";
import birthdayCake from "../assets/birthday-cake.png";

const TOTAL_SLIDES = 5;

const RED_CONFETTI = [
  // Top-left floating pills/dots
  { left: "19.5%", top: "22%", w: 12, h: 9, rotate: -25, anim: "confetti-dot-a", dur: "4.1s", delay: "-0.8s" },
  { left: "27.1%", top: "21.6%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-b", dur: "3.6s", delay: "-1.9s" },
  { left: "36.1%", top: "18.8%", w: 4, h: 4, rotate: 0, anim: "confetti-dot-c", dur: "4.9s", delay: "-0.4s" },
  // Top-right floating pills/dots
  { left: "66.6%", top: "24.2%", w: 6, h: 6, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-2.4s" },
  { left: "78.1%", top: "18.7%", w: 12, h: 8, rotate: -55, anim: "confetti-dot-c", dur: "4.6s", delay: "-1.2s" },
  // Mid-right dot beside O
  { left: "86.1%", top: "63%", w: 6, h: 6, rotate: 0, anim: "confetti-dot-a", dur: "4.4s", delay: "-3.1s" },
  // Bottom scattered red dots/pills
  { left: "12.4%", top: "75.6%", w: 14, h: 10, rotate: -48, anim: "confetti-dot-b", dur: "4.3s", delay: "-0.6s" },
  { left: "25.3%", top: "76.4%", w: 9, h: 9, rotate: 0, anim: "confetti-dot-c", dur: "3.8s", delay: "-2.1s" },
  { left: "82.6%", top: "76.5%", w: 10, h: 8, rotate: -15, anim: "confetti-dot-a", dur: "4.5s", delay: "-1.5s" },
];

const CHOCO_CRUMBS = [
  { left: "26.6%", top: "71.8%", w: 5, h: 3, rotate: 18, dur: "4.2s", delay: "-0.5s", dx: "4px", dy: "-7px", dr: "22deg" },
  { left: "29.3%", top: "74.3%", w: 6, h: 4, rotate: -22, dur: "5.1s", delay: "-2.3s", dx: "-5px", dy: "-6px", dr: "-26deg" },
  { left: "28.3%", top: "79.3%", w: 6, h: 3, rotate: 8, dur: "4.6s", delay: "-1.4s", dx: "3px", dy: "-8px", dr: "18deg" },
  { left: "32.1%", top: "76.6%", w: 5, h: 3, rotate: -12, dur: "3.9s", delay: "-3.0s", dx: "-4px", dy: "-5px", dr: "-20deg" },
  { left: "35.4%", top: "78.3%", w: 7, h: 3, rotate: 15, dur: "5.4s", delay: "-0.9s", dx: "5px", dy: "-7px", dr: "25deg" },
  { left: "36.9%", top: "79.3%", w: 5, h: 3, rotate: -30, dur: "4.4s", delay: "-1.8s", dx: "-3px", dy: "-9px", dr: "-22deg" },
  { left: "40.5%", top: "76.8%", w: 5, h: 3, rotate: 10, dur: "4.8s", delay: "-2.7s", dx: "4px", dy: "-6px", dr: "16deg" },
  { left: "43.6%", top: "78.3%", w: 4, h: 3, rotate: -14, dur: "4.1s", delay: "-0.3s", dx: "-4px", dy: "-7px", dr: "-18deg" },
  { left: "58.2%", top: "78.0%", w: 6, h: 3, rotate: 12, dur: "4.9s", delay: "-1.6s", dx: "5px", dy: "-6px", dr: "24deg" },
  { left: "63.8%", top: "77.4%", w: 5, h: 3, rotate: -18, dur: "4.3s", delay: "-2.9s", dx: "-4px", dy: "-8px", dr: "-20deg" },
  { left: "67.8%", top: "78.2%", w: 7, h: 3, rotate: 24, dur: "5.2s", delay: "-1.1s", dx: "4px", dy: "-7px", dr: "22deg" },
  { left: "71.8%", top: "76.8%", w: 5, h: 3, rotate: -10, dur: "4.0s", delay: "-2.2s", dx: "-5px", dy: "-6px", dr: "-24deg" },
  { left: "73.2%", top: "75.3%", w: 9, h: 4, rotate: 14, dur: "4.7s", delay: "-0.7s", dx: "4px", dy: "-8px", dr: "18deg" },
];

function HomePage() {
  const [activeSlide, setActiveSlide] = useState(0);

  const handlePrev = () => {
    setActiveSlide((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
  };

  const handleNext = () => {
    setActiveSlide((prev) => (prev + 1) % TOTAL_SLIDES);
  };

  return (
    <div className="w-full overflow-x-hidden">
      {/* Page 1: Full-Viewport Hero (kept exactly as designed) */}
      <section className="hero-canvas relative h-screen w-full overflow-hidden select-none flex flex-col justify-between">
        {/* Top Navigation Bar */}
        <Navbar />

      {/* Center Hero Stage */}
      <main className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {/* Giant Red Display Typography Behind Cake (left "EN", right "OY") */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 flex items-center justify-between"
          style={{
            top: "47.25%",
            transform: "translateY(-50%)",
            paddingLeft: "2.8%",
            paddingRight: "1.4%",
          }}
        >
          <span
            className="font-display uppercase text-[#F91001] leading-[0.82] whitespace-nowrap origin-left"
            style={{
              fontSize: "min(33vw, 57vh)",
              letterSpacing: "0.015em",
              transform: "scaleX(1.18)",
            }}
          >
            EN
          </span>
          <span
            className="font-display uppercase text-[#F91001] leading-[0.82] whitespace-nowrap origin-right"
            style={{
              fontSize: "min(33vw, 57vh)",
              letterSpacing: "0.015em",
              transform: "scaleX(1.18)",
            }}
          >
            OY
          </span>
        </div>

        {/* Floating Red Confetti Dots */}
        {RED_CONFETTI.map((dot, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className={`absolute rounded-full bg-[#F91001] ${dot.anim}`}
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

        {/* Small Dark Chocolate Crumbs Near Plate Base */}
        {CHOCO_CRUMBS.map((crumb, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="absolute rounded-[2px] bg-[#502112] crumb-float"
            style={{
              left: crumb.left,
              top: crumb.top,
              width: `${crumb.w}px`,
              height: `${crumb.h}px`,
              "--dot-rot": `${crumb.rotate}deg`,
              "--dur": crumb.dur,
              "--delay": crumb.delay,
              "--dx": crumb.dx,
              "--dy": crumb.dy,
              "--dr": crumb.dr,
              opacity: 0.9,
            }}
          />
        ))}

        {/* Center Birthday Cake Foreground Cutout */}
        <div
          className="relative z-20 flex flex-col items-center justify-center"
          style={{ marginTop: "-3.5vh" }}
        >
          {/* Soft grounded tabletop shadow beneath the ceramic plate */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full"
            style={{
              bottom: "2.2%",
              width: "76%",
              height: "5.5%",
              background:
                "radial-gradient(ellipse at center, rgba(45, 25, 18, 0.24) 0%, rgba(45, 25, 18, 0.08) 55%, rgba(45, 25, 18, 0) 78%)",
              filter: "blur(6px)",
            }}
          />
          <img
            src={birthdayCake}
            alt="Happy Birthday cake with lit candles, strawberries, and chocolate drip"
            className="relative z-10 object-contain select-none"
            style={{
              height: "min(59.5vh, 45.5vw)",
              maxWidth: "82vw",
            }}
            draggable={false}
          />
        </div>
      </main>

      {/* Bottom Controls Bar */}
      <footer className="relative z-30 flex items-end justify-between px-7 sm:px-10 pb-6 sm:pb-7">
        {/* Bottom-Left Tagline */}
        <div className="flex flex-col max-w-[34vw]">
          <h1 className="text-[20px] sm:text-[25px] font-extrabold tracking-[-0.02em] leading-[1.15] text-[#0A0A0A]">
            Never Miss a Birthday
          </h1>
          <p className="mt-1 text-[12.5px] sm:text-[14px] font-medium text-[#1D1D1D] leading-snug">
            Save your friends&apos; dates &amp; get alerts on Email or WhatsApp.
          </p>
        </div>

        {/* Bottom-Center Pagination Pill Dots */}
        <div
          className="absolute left-1/2 -translate-x-1/2 bottom-7 sm:bottom-9 flex items-center gap-3"
          role="tablist"
          aria-label="Slides"
        >
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
            const isActive = idx === activeSlide;
            return (
              <button
                key={idx}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setActiveSlide(idx)}
                className={
                  isActive
                    ? "h-[10px] w-[22px] rounded-full bg-[#0A0A0A] border-[1.7px] border-[#0A0A0A] cursor-pointer transition-all"
                    : "h-[10px] w-[18px] rounded-full bg-transparent border-[1.7px] border-[#0A0A0A] cursor-pointer hover:bg-[#0A0A0A]/15 transition-all"
                }
              />
            );
          })}
        </div>

        {/* Bottom-Right CTA + Arrow Buttons */}
        <div className="flex items-center gap-3">
          <Link
            to="/date-fix"
            className="inline-flex items-center gap-2.5 rounded-full bg-[#0A0A0A] px-6 sm:px-7 py-3 sm:py-[14px] text-[12px] sm:text-[13.5px] font-extrabold tracking-[0.04em] text-white uppercase whitespace-nowrap hover:bg-[#1f1f1f] transition-colors"
          >
            <span>Add Birthday</span>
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
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </Link>

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="inline-flex h-[42px] w-[42px] sm:h-[46px] sm:w-[46px] items-center justify-center rounded-full border-[1.5px] border-[#0A0A0A] text-[#0A0A0A] cursor-pointer hover:bg-[#0A0A0A] hover:text-white transition-colors"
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
              <path d="M19 12H5" />
              <path d="m11 6-6 6 6 6" />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next slide"
            className="inline-flex h-[42px] w-[42px] sm:h-[46px] sm:w-[46px] items-center justify-center rounded-full border-[1.5px] border-[#0A0A0A] text-[#0A0A0A] cursor-pointer hover:bg-[#0A0A0A] hover:text-white transition-colors"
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
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
          </button>
        </div>
      </footer>
      </section>

      {/* Page 2: How It Works & How To Get It Done */}
      <HowItWorksSection />

      {/* Page 3: Simple Yearly Pricing */}
      <PricingSection />

      {/* Page 4: AAA isolutions Company Section with Rotating Quotes */}
      <CompanySection />
    </div>
  );
}

export default HomePage;
