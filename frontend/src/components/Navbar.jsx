import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const FREE_LIMIT = 1;

const NAV_LINKS = [
  { label: "Home", to: "/" },
  { label: "How To Use", to: "/#how-it-works", sectionId: "how-it-works" },
  { label: "Pricing", to: "/pricing" },
];

function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const menuRef = useRef(null);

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

  // Close dropdown automatically when route changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Reset image error flag if the signed-in user changes
  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatar_url]);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    const handleNavClick = (link, event) => {
    const onHome = location.pathname === "/" || location.pathname === "/home";
    if (link.sectionId && onHome) {
      event.preventDefault();
      document
        .getElementById(link.sectionId)
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (link.to === "/" && onHome && !location.hash) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/");
  };

  const showAvatarImg = Boolean(user?.avatar_url) && !avatarFailed;

  const handleNavClick = (link, event) => {
    const onHome = location.pathname === "/" || location.pathname === "/home";
    if (link.sectionId && onHome) {
      event.preventDefault();
      document
        .getElementById(link.sectionId)
        ?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (link.to === "/" && onHome && !location.hash) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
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
            onClick={(e) => handleNavClick(link, e)}
            className="text-[13px] lg:text-[14.5px] font-extrabold tracking-[0.02em] text-[#0A0A0A] uppercase whitespace-nowrap hover:opacity-75 transition-opacity"
          >
            {link.label}
          </Link>
        ))}
      </nav>

      {/* Right Controls: Plan Pill + Login or Combined Account Menu */}
      <div className="flex items-center gap-3 shrink-0">
        <Link
          to="/pricing"
          title="View Pricing"
          className="inline-flex items-center rounded-full bg-[#0A0A0A] px-4 py-2 text-[12px] font-bold tracking-[0.02em] text-white whitespace-nowrap hover:bg-[#222222] transition-colors"
        >
          {badgeText}
        </Link>

        {user ? (
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
              className={`inline-flex items-center gap-2 rounded-full border-[1.5px] bg-white pl-1.5 pr-3 py-1 text-[12px] font-extrabold text-[#0A0A0A] whitespace-nowrap cursor-pointer transition-all ${
                menuOpen
                  ? "border-[#0A0A0A] shadow-[0_6px_18px_rgba(10,10,10,0.1)]"
                  : "border-[#0A0A0A]/20 hover:border-[#0A0A0A] shadow-[0_4px_12px_rgba(10,10,10,0.04)]"
              }`}
            >
              {/* Account Logo (Google Avatar or Red Account Badge) */}
              {showAvatarImg ? (
                <img
                  src={user.avatar_url}
                  alt=""
                  onError={() => setAvatarFailed(true)}
                  className="h-[26px] w-[26px] rounded-full object-cover border border-[#0A0A0A]/10 shrink-0"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[#e5392d] text-white"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" />
                  </svg>
                </span>
              )}

              <span className="hidden sm:inline">{firstName}</span>

              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className={`text-[#525252] transition-transform duration-200 ${
                  menuOpen ? "rotate-180" : ""
                }`}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {/* Dropdown Menu */}
            {menuOpen && (
              <div
                role="menu"
                aria-label="Account options"
                className="absolute right-0 mt-2.5 w-[240px] rounded-[22px] border border-[#0A0A0A]/12 bg-white p-2 shadow-[0_20px_50px_rgba(10,10,10,0.16)] z-50"
              >
                {/* User Identity Header */}
                <div className="px-3.5 py-2.5 border-b border-[#0A0A0A]/10">
                  <p className="text-[13px] font-extrabold text-[#0A0A0A] truncate">
                    {user.username}
                  </p>
                  <p className="text-[11px] font-medium text-[#6E665F] truncate">
                    {user.email}
                  </p>
                </div>

                {/* Menu Links */}
                <div className="py-1.5 space-y-0.5">
                  <Link
                    to="/reminders"
                    role="menuitem"
                    className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[12.5px] font-bold transition-colors ${
                      location.pathname === "/reminders"
                        ? "bg-[#FAF7F4] text-[#e5392d]"
                        : "text-[#0A0A0A] hover:bg-[#FAF7F4] hover:text-[#e5392d]"
                    }`}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                      <path d="M8 14h.01M12 14h.01M16 14h.01" />
                    </svg>
                    <span>My Reminders</span>
                  </Link>

                  <Link
                    to="/billing"
                    role="menuitem"
                    className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[12.5px] font-bold transition-colors ${
                      location.pathname === "/billing"
                        ? "bg-[#FAF7F4] text-[#e5392d]"
                        : "text-[#0A0A0A] hover:bg-[#FAF7F4] hover:text-[#e5392d]"
                    }`}
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <path d="M2 10h20" />
                    </svg>
                    <span>Billing</span>
                  </Link>
                </div>

                <div className="pt-1.5 border-t border-[#0A0A0A]/10">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[12.5px] font-extrabold text-[#e5392d] cursor-pointer hover:bg-[#e5392d]/8 transition-colors"
                  >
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
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <polyline points="16 17 21 12 16 7" />
                      <line x1="21" y1="12" x2="9" y2="12" />
                    </svg>
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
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
