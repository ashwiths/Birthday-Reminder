import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import {
  createOrder,
  getPlans,
  selectPlan,
  verifyPayment,
} from "../services/paymentService.js";

const FALLBACK_PLANS = [
  {
    id: "free",
    name: "Free",
    price_usd: 0,
    amount_inr_paise: 0,
    currency: "USD",
    billing_period: "year",
    max_birthdays: 1,
    is_popular: false,
    tagline: "Start remembering the people who matter most.",
    features: [
      "Up to 1 birthday reminder",
      "Email & WhatsApp alert options",
    ],
    cta_label: "Get Started",
  },
  {
    id: "basic",
    name: "Basic",
    price_usd: 1,
    amount_inr_paise: 8500,
    currency: "USD",
    billing_period: "year",
    max_birthdays: 10,
    is_popular: false,
    tagline: "Room for family, best friends, and coworkers.",
    features: [
      "Up to 10 birthday reminders",
      "Email & WhatsApp alert options",
      "Yearly auto-repeat reminders",
    ],
    cta_label: "Choose Basic",
  },
  {
    id: "unlimited",
    name: "Unlimited",
    price_usd: 3,
    amount_inr_paise: 25500,
    currency: "USD",
    billing_period: "year",
    max_birthdays: -1,
    is_popular: true,
    tagline: "Never run out of slots — celebrate everyone.",
    features: [
      "Unlimited birthday reminders",
      "Email & WhatsApp alert options",
      "Yearly auto-repeat + priority alerts",
    ],
    cta_label: "Go Unlimited",
  },
];

const SECTION_DOTS = [
  { left: "4.5%", top: "17%", w: 10, h: 8, rotate: -24, anim: "confetti-dot-a", dur: "4.4s", delay: "-1.0s" },
  { left: "94%", top: "20%", w: 8, h: 8, rotate: 0, anim: "confetti-dot-b", dur: "4.0s", delay: "-2.1s" },
  { left: "91.5%", top: "82%", w: 11, h: 8, rotate: 28, anim: "confetti-dot-c", dur: "4.8s", delay: "-0.8s" },
  { left: "6%", top: "84%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-b", dur: "4.1s", delay: "-1.6s" },
];

function formatExpiry(isoDate) {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function PricingSection({ standalone = false }) {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState(FALLBACK_PLANS);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [selectingId, setSelectingId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [error, setError] = useState("");

  const currentPlanId = user
    ? user.plan || (user.is_paid ? "unlimited" : "free")
    : null;

  useEffect(() => {
    let active = true;
    getPlans()
      .then((serverPlans) => {
        if (active && Array.isArray(serverPlans) && serverPlans.length > 0) {
          setPlans(serverPlans);
        }
      })
      .catch(() => {
        // Keep fallback plan definitions so the UI remains usable if API is briefly offline.
      })
      .finally(() => {
        if (active) setLoadingPlans(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handlePlanAction = async (plan) => {
    setError("");
    setConfirmation(null);

    if (!user) {
      navigate("/login");
      return;
    }
    if (currentPlanId === plan.id) {
      return;
    }

    // Free plan switch does not require Razorpay checkout
    if (plan.id === "free") {
      setSelectingId(plan.id);
      try {
        const result = await selectPlan("free");
        if (result?.user) {
          updateUser(result.user);
        }
        setConfirmation({
          message: result?.message || "Switched to Free plan.",
          expiresAt: null,
          invoiceId: result?.payment?.invoice_id || "",
          paid: false,
        });
      } catch (err) {
        setError(
          err?.response?.data?.error ||
            "Could not switch to Free plan right now. Please try again."
        );
      } finally {
        setSelectingId(null);
      }
      return;
    }

    if (typeof window === "undefined" || typeof window.Razorpay !== "function") {
      setError(
        "Razorpay Checkout script failed to load. Please check your internet connection or disable ad blockers."
      );
      return;
    }

    setSelectingId(plan.id);
    try {
      const order = await createOrder(plan.id);

      const options = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: "ENJOY Birthday Reminder",
        description: `${plan.name} Plan — 1 Year`,
        order_id: order.order_id,
        theme: { color: "#e5392d" },
        prefill: {
          name: user.username || "",
          email: user.email || "",
        },
        modal: {
          ondismiss: () => {
            setSelectingId(null);
            setError("Checkout was cancelled before payment completed.");
          },
        },
        handler: async (response) => {
          try {
            const verified = await verifyPayment({
              plan_id: plan.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (verified?.user) {
              updateUser(verified.user);
            }
            setError("");
            navigate("/billing", {
              state: {
                upgradedPlan: plan.name,
                upgradeMessage:
                  verified?.message ||
                  `Upgraded to ${plan.name} — Valid for 1 year!`,
                invoice: verified?.invoice || null,
              },
            });
          } catch (verifyErr) {
            setError(
              verifyErr?.response?.data?.error ||
                "Payment received, but verification failed. Please contact support."
            );
          } finally {
            setSelectingId(null);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        setSelectingId(null);
        setError(
          resp?.error?.description || "Payment failed. Please try again."
        );
      });
      rzp.open();
    } catch (err) {
      setSelectingId(null);
      setError(
        err?.response?.data?.error ||
          "Could not start Razorpay checkout right now. Please try again."
      );
    }
  };

  const HeadingTag = standalone ? "h1" : "h2";

  return (
    <section
      id="pricing"
      aria-labelledby="pricing-heading"
      className={
        standalone
          ? "flex-1 w-full max-w-5xl mx-auto px-6 sm:px-10 pt-12 sm:pt-16 pb-16 sm:pb-20 flex flex-col"
          : "hero-canvas relative min-h-screen w-full overflow-hidden border-t border-[#0A0A0A]/8 flex flex-col justify-center px-7 sm:px-10 pt-24 sm:pt-28 pb-16 sm:pb-20"
      }
    >
      {/* Subtle Animated Red Confetti & Faint Watermark on Home Page */}
      {!standalone && (
        <>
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

          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display uppercase text-[#F91001]/[0.04] leading-none whitespace-nowrap select-none"
            style={{ fontSize: "min(27vw, 40vh)", letterSpacing: "0.04em" }}
          >
            PRICING
          </span>
        </>
      )}

      <div className={standalone ? "w-full" : "relative z-10 max-w-5xl w-full mx-auto"}>
        {/* Centered Header */}
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#e5392d] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            Yearly Plans
          </span>

          <HeadingTag
            id="pricing-heading"
            className="mt-4 text-[34px] sm:text-[48px] font-extrabold tracking-[-0.03em] leading-[1.08] text-[#0A0A0A]"
          >
            Simple Yearly Pricing
          </HeadingTag>

          <p className="mt-3 text-[15px] sm:text-[16.5px] font-medium text-[#525252] leading-relaxed">
            Start free with 1 birthday. Upgrade anytime for a full year.
          </p>
        </div>

        {/* Inline Confirmation Banner */}
        {confirmation && (
          <div
            role="status"
            className="mt-8 rounded-2xl border-[1.5px] border-[#0A0A0A]/15 bg-white px-5 py-4 shadow-[0_12px_30px_rgba(10,10,10,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e5392d] text-white">
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
              <div>
                <p className="text-[14px] font-extrabold text-[#0A0A0A]">
                  {confirmation.message}
                </p>
                <p className="mt-0.5 text-[12.5px] font-medium text-[#525252]">
                  {confirmation.expiresAt
                    ? `Active until ${confirmation.expiresAt}. `
                    : "You can upgrade again anytime. "}
                  {confirmation.invoiceId && `Invoice: ${confirmation.invoiceId}.`}
                </p>
              </div>
            </div>

            <div className="self-start sm:self-center flex items-center gap-2">
              <Link
                to="/billing"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.04em] text-white hover:bg-[#e5392d] transition-colors whitespace-nowrap"
              >
                <span>My Billing</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>

              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="rounded-full border border-[#0A0A0A]/20 px-3.5 py-1.5 text-[11.5px] font-bold text-[#0A0A0A] cursor-pointer hover:border-[#0A0A0A] transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Inline Error Banner */}
        {error && (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-[#e5392d]/30 bg-[#e5392d]/8 px-5 py-3.5 text-[13.5px] font-semibold text-[#c6281c] text-center"
          >
            {error}
          </div>
        )}

        {/* 3-Column Responsive Pricing Grid */}
        <div
          aria-label="Pricing plans"
          className={`mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7 items-stretch transition-opacity ${
            loadingPlans ? "opacity-90" : "opacity-100"
          }`}
        >
          {plans.map((plan) => {
            const isPopular = Boolean(plan.is_popular);
            const isCurrent = user && currentPlanId === plan.id;
            const isBusy = selectingId === plan.id;
            const isAnyBusy = selectingId !== null;

            const cardBorder = isPopular
              ? "border-[2px] border-[#e5392d] shadow-[0_24px_54px_rgba(229,57,45,0.14)]"
              : isCurrent
                ? "border-[2px] border-[#0A0A0A] shadow-[0_18px_40px_rgba(10,10,10,0.08)]"
                : "border-[1.5px] border-[#0A0A0A]/12 shadow-[0_14px_34px_rgba(10,10,10,0.05)]";

            const ctaText = (() => {
              if (isBusy) return "Updating...";
              if (isCurrent) return "Current Plan";
              if (plan.id === "free") {
                return user ? "Switch to Free" : "Get Started";
              }
              return plan.cta_label;
            })();

            const buttonClasses = (() => {
              if (isCurrent) {
                return "w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#f8f6f3] border-[1.5px] border-[#0A0A0A]/20 px-6 py-3.5 text-[13px] font-extrabold uppercase tracking-[0.04em] text-[#525252] cursor-default";
              }
              if (isPopular) {
                return "w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#e5392d] px-6 py-3.5 text-[13px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer hover:bg-[#cc2e23] disabled:opacity-60 disabled:cursor-not-allowed transition-colors";
              }
              return "w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0A0A0A] px-6 py-3.5 text-[13px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer hover:bg-[#e5392d] disabled:opacity-60 disabled:cursor-not-allowed transition-colors";
            })();

            return (
              <article
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-[28px] bg-white p-7 sm:p-8 ${cardBorder}`}
              >
                {/* Floating Most Popular Badge */}
                {isPopular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-[#e5392d] px-4 py-1 text-[11px] font-extrabold uppercase tracking-[0.07em] text-white whitespace-nowrap shadow-[0_6px_16px_rgba(229,57,45,0.3)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    Most Popular
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
                      {plan.name}
                    </h3>

                    {isCurrent && (
                      <span className="inline-flex items-center rounded-full bg-[#0A0A0A] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em] text-white">
                        Active
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-[13.5px] font-medium text-[#525252] leading-snug">
                    {plan.tagline}
                  </p>

                  {/* Price */}
                  <div className="mt-6 pb-6 border-b border-[#0A0A0A]/10">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-[52px] leading-none text-[#0A0A0A]">
                        ${plan.price_usd}
                      </span>
                      <span className="text-[14px] font-bold text-[#666666]">
                        / {plan.billing_period}
                      </span>
                    </div>
                    {plan.amount_inr_paise > 0 && (
                      <p className="mt-1.5 text-[11.5px] font-semibold text-[#6E665F]">
                        Charged ₹{Math.round(plan.amount_inr_paise / 100)} via
                        Razorpay (UPI / Card)
                      </p>
                    )}
                  </div>

                  {/* Feature List */}
                  <ul className="mt-6 space-y-3.5">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-[14px] font-semibold text-[#1F1F1F]"
                      >
                        <span
                          className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            isPopular
                              ? "bg-[#e5392d] text-white"
                              : "bg-[#f8f6f3] text-[#e5392d]"
                          }`}
                        >
                          <svg
                            width="11"
                            height="11"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Action Button */}
                <div className="mt-8 pt-2">
                  <button
                    type="button"
                    disabled={isCurrent || isAnyBusy}
                    onClick={() => handlePlanAction(plan)}
                    className={buttonClasses}
                  >
                    <span>{ctaText}</span>
                    {!isCurrent && !isBusy && <span aria-hidden="true">&rarr;</span>}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Billing Note */}
        <p className="mt-10 text-center text-[13px] font-medium text-[#666666]">
          All plans are billed once per year. USD prices are charged in INR via
          Razorpay (UPI / Card / Netbanking).
        </p>
      </div>
    </section>
  );
}

export default PricingSection;
