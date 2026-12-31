import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import WishPreviewCard from "../components/WishPreviewCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { createBirthday } from "../services/birthdayService.js";
import { formatBirthdayLabel, parseInitialDate } from "../utils/calendarUtils.js";
import { saveLastReminder } from "../utils/downloadReminderCard.js";
import { clearDraft, loadDraft } from "../utils/wishTemplates.js";

const COUNTRY_CODES = [
  { code: "+91", label: "IN +91" },
  { code: "+1", label: "US +1" },
  { code: "+44", label: "UK +44" },
  { code: "+61", label: "AU +61" },
  { code: "+65", label: "SG +65" },
  { code: "+971", label: "AE +971" },
  { code: "+49", label: "DE +49" },
  { code: "+33", label: "FR +33" },
  { code: "+81", label: "JP +81" },
];

const CHANNEL_OPTIONS = [
  { id: "email", label: "Email" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "both", label: "Both" },
];

const SIDE_DOTS = [
  { left: "1.6%", top: "24%", w: 11, h: 8, rotate: -26, anim: "confetti-dot-a", dur: "4.4s", delay: "-1.0s" },
  { left: "2.8%", top: "62%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-2.2s" },
  { left: "97%", top: "24%", w: 9, h: 9, rotate: 0, anim: "confetti-dot-b", dur: "4.2s", delay: "-1.6s" },
  { left: "96%", top: "66%", w: 11, h: 8, rotate: -38, anim: "confetti-dot-c", dur: "4.8s", delay: "-0.8s" },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function ContactPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const savedDraft = useMemo(() => loadDraft(), []);
  const routeState = location.state || {};
  const urlOrStateDate = useMemo(
    () => parseInitialDate(searchParams, routeState),
    [searchParams, routeState]
  );

  const birthdayData = useMemo(() => {
    const month =
      urlOrStateDate?.month ??
      (Number.isInteger(savedDraft?.month) ? savedDraft.month : null);
    const day =
      urlOrStateDate?.day ??
      (Number.isInteger(savedDraft?.day) ? savedDraft.day : null);
    return {
      month,
      day,
      formattedDate: month && day ? formatBirthdayLabel(month, day) : "",
      friendName: (routeState.friendName ?? savedDraft?.friendName ?? "").trim(),
      relationship: routeState.relationship ?? savedDraft?.relationship ?? "Best Friend",
      message: routeState.message ?? savedDraft?.message ?? "",
      timing: routeState.timing ?? savedDraft?.timing ?? "on_day",
      repeatYearly:
        typeof routeState.repeatYearly === "boolean"
          ? routeState.repeatYearly
          : typeof savedDraft?.repeatYearly === "boolean"
            ? savedDraft.repeatYearly
            : true,
    };
  }, [urlOrStateDate, routeState, savedDraft]);

  const [channel, setChannel] = useState("email");
  const [email, setEmail] = useState(user?.email || "");
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [error, setError] = useState("");
  const [upgradeRequired, setUpgradeRequired] = useState(false);
  const [saving, setSaving] = useState(false);

  // Pre-fill email if user auth finishes hydrating after initial mount
  useEffect(() => {
    if (!email && user?.email) {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  const showEmail = channel === "email" || channel === "both";
  const showWhatsApp = channel === "whatsapp" || channel === "both";

  const formattedWhatsapp = phoneDigits.trim()
    ? `${countryCode} ${phoneDigits.trim()}`
    : "";

  const backToContentLink =
    birthdayData.month && birthdayData.day
      ? `/content?month=${birthdayData.month}&day=${birthdayData.day}`
      : "/content";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setUpgradeRequired(false);

    if (!user) {
      navigate("/login");
      return;
    }

    if (!birthdayData.month || !birthdayData.day) {
      setError("Please pick a birthday date first.");
      return;
    }
    if (!birthdayData.friendName) {
      setError("Please add your friend's name on Step 4 first.");
      return;
    }

    if (showEmail && !EMAIL_REGEX.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    const fullDigits = `${countryCode}${phoneDigits}`.replace(/\D/g, "");
    if (showWhatsApp && (fullDigits.length < 8 || fullDigits.length > 15)) {
      setError("Please enter a valid WhatsApp number (8–15 digits including country code).");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        friend_name: birthdayData.friendName,
        birth_month: birthdayData.month,
        birth_day: birthdayData.day,
        relationship: birthdayData.relationship,
        message: birthdayData.message,
        timing: birthdayData.timing,
        repeat_yearly: birthdayData.repeatYearly,
        channel,
        recipient_email: showEmail ? email.trim().toLowerCase() : "",
        recipient_whatsapp: showWhatsApp ? `+${fullDigits}` : "",
      };

      const res = await createBirthday(payload);
      saveLastReminder(res.birthday);
      clearDraft();
      navigate("/success", { state: { reminder: res.birthday } });
    } catch (err) {
      if (err?.response?.status === 403 && err?.response?.data?.upgrade_required) {
        setUpgradeRequired(true);
        setError(err.response.data.error || "Plan limit reached.");
      } else {
        setError(
          err?.response?.data?.error ||
            "Could not save your reminder right now. Please try again."
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="hero-canvas relative min-h-screen w-full overflow-x-clip text-[#0A0A0A] flex flex-col">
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

      <main className="relative z-10 flex-1 w-full max-w-[1200px] mx-auto px-6 sm:px-9 pt-6 pb-10 flex flex-col justify-center">
        {/* Header */}
        <header className="pb-6">
          <div className="flex items-center gap-2.5">
            <Link
              to={backToContentLink}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0A0A0A]/15 bg-white px-3.5 py-1 text-[11.5px] font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
            >
              <span aria-hidden="true">&larr;</span>
              <span>Back</span>
            </Link>

            <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              Step 5 &middot; Contact
            </span>
          </div>

          <h1 className="mt-2.5 text-[32px] sm:text-[42px] font-extrabold tracking-[-0.03em] leading-[1.06] text-[#0A0A0A]">
            Where Should We{" "}
            <span className="font-display font-normal uppercase tracking-[0.02em] text-[#F91001]">
              Send It?
            </span>
          </h1>

          <p className="mt-1.5 text-[14px] font-medium text-[#525252]">
            Choose WhatsApp, Email, or both — and double-check your live preview.
          </p>
        </header>

        {/* 2-Column Responsive Layout (aligned top-to-bottom) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Contact Form Card */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-7 h-full rounded-[26px] border border-[#0A0A0A]/12 bg-white p-6 sm:p-8 shadow-[0_12px_30px_rgba(10,10,10,0.05)] flex flex-col justify-between gap-6"
          >
            <div className="space-y-6">
              {/* Compact Summary Pill */}
              <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#0A0A0A]/12 bg-[#FAF7F4] px-4 py-2 text-[13px] font-bold text-[#0A0A0A]">
                <span aria-hidden="true">📅</span>
                <span>
                  {birthdayData.formattedDate || "No date picked"}
                  {birthdayData.friendName ? ` · For ${birthdayData.friendName}` : ""}
                </span>
                <span className="h-3.5 w-px bg-[#0A0A0A]/15" aria-hidden="true" />
                <Link
                  to={backToContentLink}
                  className="text-[12px] font-extrabold text-[#F91001] hover:underline"
                >
                  Edit
                </Link>
              </div>

              {/* Channel Selector Pills */}
              <div>
                <span className="block text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6E665F] mb-2.5">
                  Delivery Channel
                </span>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Delivery channel"
                >
                  {CHANNEL_OPTIONS.map((opt) => {
                    const active = channel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setChannel(opt.id);
                          setError("");
                        }}
                        className={`rounded-full border-[1.5px] px-5 py-2 text-[13px] font-extrabold cursor-pointer transition-colors ${
                          active
                            ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                            : "border-[#0A0A0A]/15 bg-[#FAF7F4] text-[#3F3A36] hover:border-[#0A0A0A]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Email Input */}
              {showEmail && (
                <div>
                  <label
                    htmlFor="recipient-email"
                    className="block text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6E665F] mb-2"
                  >
                    Gmail / Email Address
                  </label>
                  <input
                    id="recipient-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    placeholder="you@gmail.com"
                    className="w-full rounded-full border-[1.5px] border-[#0A0A0A]/15 bg-[#FAF7F4] px-5 py-3 text-[14.5px] font-semibold text-[#0A0A0A] placeholder:text-[#9c948d] focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              )}

              {/* WhatsApp Input */}
              {showWhatsApp && (
                <div>
                  <label
                    htmlFor="recipient-whatsapp"
                    className="block text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#6E665F] mb-2"
                  >
                    WhatsApp Number
                  </label>
                  <div className="flex items-center gap-2.5">
                    <select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="shrink-0 rounded-full border-[1.5px] border-[#0A0A0A]/15 bg-[#FAF7F4] px-4 py-3 text-[14px] font-bold text-[#0A0A0A] focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors cursor-pointer"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>

                    <input
                      id="recipient-whatsapp"
                      type="tel"
                      inputMode="numeric"
                      value={phoneDigits}
                      onChange={(e) => {
                        setPhoneDigits(e.target.value.replace(/[^\d\s-]/g, ""));
                        setError("");
                      }}
                      placeholder="9876543210"
                      className="w-full rounded-full border-[1.5px] border-[#0A0A0A]/15 bg-[#FAF7F4] px-5 py-3 text-[14.5px] font-semibold text-[#0A0A0A] placeholder:text-[#9c948d] focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Logged-out prompt */}
              {!user && (
                <div className="rounded-2xl border border-[#0A0A0A]/12 bg-[#FAF7F4] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[13px] font-semibold text-[#3F3A36]">
                    Please log in to save this birthday reminder.
                  </p>
                  <Link
                    to="/login"
                    className="inline-flex items-center rounded-full bg-[#0A0A0A] px-4 py-1.5 text-[12px] font-extrabold text-white hover:bg-[#F91001] transition-colors"
                  >
                    Login &rarr;
                  </Link>
                </div>
              )}

              {/* Plan Limit Upgrade Card (403 upgrade_required) */}
              {upgradeRequired && (
                <div
                  role="alert"
                  className="rounded-2xl border-[1.5px] border-[#F91001] bg-[#F91001]/8 px-5 py-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-[14px] font-extrabold text-[#C82319]">
                      Plan limit reached
                    </p>
                    <p className="mt-0.5 text-[12.5px] font-medium text-[#3F3A36]">
                      Upgrade your plan to save more birthday reminders.
                    </p>
                  </div>
                  <Link
                    to="/pricing"
                    className="inline-flex items-center rounded-full bg-[#F91001] px-5 py-2 text-[12px] font-extrabold uppercase tracking-[0.04em] text-white hover:bg-[#0A0A0A] transition-colors"
                  >
                    Upgrade &rarr;
                  </Link>
                </div>
              )}

              {/* Inline Validation / API Error */}
              {error && !upgradeRequired && (
                <p
                  role="alert"
                  className="rounded-2xl border border-[#F91001]/35 bg-[#F91001]/8 px-4 py-2.5 text-[13px] font-bold text-[#C82319]"
                >
                  {error}
                </p>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <Link
                to={backToContentLink}
                className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-[#0A0A0A]/15 px-5 py-3 text-[12.5px] font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
              >
                <span aria-hidden="true">&larr;</span>
                <span>Back</span>
              </Link>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F91001] px-8 py-3.5 text-[13px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer shadow-[0_10px_24px_rgba(249,16,1,0.22)] hover:bg-[#0A0A0A] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                <span>{saving ? "Saving..." : "Save Reminder"}</span>
                {!saving && <span aria-hidden="true">&rarr;</span>}
              </button>
            </div>
          </form>

          {/* Right Column: Live Preview Card */}
          <section className="lg:col-span-5 flex flex-col">
            <WishPreviewCard
              formattedDate={birthdayData.formattedDate}
              friendName={birthdayData.friendName}
              message={birthdayData.message}
              timing={birthdayData.timing}
              repeatYearly={birthdayData.repeatYearly}
              defaultChannel={channel === "email" ? "email" : "whatsapp"}
              recipientEmail={showEmail ? email.trim() : ""}
              recipientWhatsapp={showWhatsApp ? formattedWhatsapp : ""}
            />
          </section>
        </div>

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

export default ContactPage;
