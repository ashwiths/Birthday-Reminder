import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const FREE_LIMIT = 1;

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "Contact", to: "/contact" },
  { label: "Pricing", to: "/pricing" },
];

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const activePlan = user?.plan || (user?.is_paid ? "unlimited" : "free");
  const badgeText =
    activePlan === "unlimited"
      ? "Unlimited"
      : activePlan === "basic"
        ? "Basic · 10"
        : `${Math.max(0, FREE_LIMIT - (user?.reminders_sent || 0))} Free Left`;

  const firstName = user?.username
    ? user.username.trim().split(/\s+/)[0]
    : "";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="relative z-30 flex items-center justify-between gap-4 px-7 sm:px-10 pt-5 sm:pt-7">
      {/* Brand Logo: ENJOY + red dot under J */}
      <Link
        to="/"
        title="Birthday Reminder"
        className="relative inline-flex flex-col items-center leading-none shrink-0"
        aria-label="Birthday Reminder"
      >
        <span className="font-logo font-black text-[19px] sm:text-[22px] tracking-[0.04em] text-[#0A0A0A] leading-none">
          ENJOY
        </span>
        <span
          className="mt-[2px] inline-block h-[6px] w-[6px] rounded-full bg-[#e5392d]"
          style={{ transform: "translateX(-2px)" }}
        />
      </Link>

      {/* Center Navigation Links (true horizontal center) */}
      <nav
        className="hidden md:flex items-center gap-10 lg:gap-16 md:absolute md:left-1/2 md:-translate-x-1/2"
        aria-label="Primary"
      >
        {NAV_LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="text-[13px] lg:text-[14.5px] font-extrabold tracking-[0.02em] text-[#0A0A0A] uppercase whitespace-nowrap hover:opacity-75 transition-opacity"
          >
            {link.label}
          </Link>
        ))}
      </nav>

      {/* Right Controls: Free Limit / Pro Pill + Login or User/Logout */}
      <div className="flex items-center gap-3 shrink-0">
        <Link
          to="/pricing"
          title="View Pricing"
          className="inline-flex items-center rounded-full bg-[#0A0A0A] px-4 py-2 text-[12px] font-bold tracking-[0.02em] text-white whitespace-nowrap hover:bg-[#222222] transition-colors"
        >
          {badgeText}
        </Link>

        {user ? (
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#0A0A0A]/25 bg-white/80 px-3.5 py-1.5 text-[12px] font-bold text-[#0A0A0A] whitespace-nowrap"
              title={user.email}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
              </svg>
              <span>{firstName}</span>
            </span>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center rounded-full border-[1.5px] border-[#0A0A0A] bg-transparent px-3.5 py-1.5 text-[12px] font-extrabold text-[#0A0A0A] whitespace-nowrap cursor-pointer hover:bg-[#e5392d] hover:border-[#e5392d] hover:text-white transition-colors"
            >
              Logout
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="inline-flex items-center rounded-full border-[1.5px] border-[#0A0A0A] bg-transparent px-5 py-1.5 text-[12px] font-extrabold tracking-[0.02em] text-[#0A0A0A] whitespace-nowrap hover:bg-[#e5392d] hover:border-[#e5392d] hover:text-white transition-colors"
          >
            Login
          </Link>
        )}
      </div>
    </header>
  );
}

export default Navbar;
