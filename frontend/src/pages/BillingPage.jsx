import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import ReceiptModal from "../components/ReceiptModal.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getBilling } from "../services/paymentService.js";

const BILLING_DOTS = [
  { left: "2.4%", top: "24%", w: 11, h: 8, rotate: -26, anim: "confetti-dot-a", dur: "4.4s", delay: "-1.0s" },
  { left: "3.4%", top: "68%", w: 7, h: 7, rotate: 0, anim: "confetti-dot-b", dur: "3.9s", delay: "-2.1s" },
  { left: "96.6%", top: "22%", w: 9, h: 9, rotate: 0, anim: "confetti-dot-b", dur: "4.2s", delay: "-1.5s" },
  { left: "95.6%", top: "70%", w: 11, h: 8, rotate: -36, anim: "confetti-dot-c", dur: "4.8s", delay: "-0.8s" },
];

const STATUS_BADGE_CLASSES = {
  PAID: "bg-[#0A0A0A] text-white border-[#0A0A0A]",
  PENDING: "bg-[#FAF7F4] text-[#0A0A0A] border-[#0A0A0A]/25",
  FAILED: "bg-[#F91001] text-white border-[#F91001]",
};

function formatBillingDate(rawDate) {
  if (!rawDate) return "—";
  const normalized =
    typeof rawDate === "string" && !rawDate.includes("T")
      ? `${rawDate.replace(" ", "T")}Z`
      : rawDate;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function BillingPage() {
  const { user, initializing } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [billing, setBilling] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isUpgradePrompt, setIsUpgradePrompt] = useState(false);
  const [upgradeBanner, setUpgradeBanner] = useState(null);

  // Capture fresh post-upgrade invoice state once, show banner & prompt to print/skip
  useEffect(() => {
    const state = location.state;
    if (!state?.invoice && !state?.upgradeMessage) return;

    setUpgradeBanner({
      message: state.upgradeMessage || "Your plan has been upgraded!",
      invoiceId: state.invoice?.invoice_id || "",
    });
    if (state.invoice) {
      setSelectedInvoice(state.invoice);
      setIsUpgradePrompt(true);
    }
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  const handleCloseInvoiceModal = () => {
    setSelectedInvoice(null);
    setIsUpgradePrompt(false);
  };

  const fetchBilling = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
      const data = await getBilling();
      setBilling(data);
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          "Could not load your billing details right now."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchBilling();
    } else {
      setBilling(null);
    }
  }, [user, fetchBilling]);

  if (!initializing && !user) {
    return (
      <div className="hero-canvas relative min-h-screen w-full overflow-x-clip text-[#0A0A0A] flex flex-col">
        <Navbar />
        <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
          <div className="w-full max-w-[460px] rounded-[28px] border-[1.5px] border-[#0A0A0A]/12 bg-white p-8 sm:p-10 text-center shadow-[0_18px_46px_rgba(10,10,10,0.06)]">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              Account &middot; Billing
            </span>
            <h1 className="mt-4 text-[26px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
              Sign in to view billing
            </h1>
            <p className="mt-2 text-[14px] font-medium text-[#525252] leading-relaxed">
              Log in to manage your yearly plan, birthday slots, and invoice
              history.
            </p>
            <Link
              to="/login"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#F91001] px-7 py-3 text-[12.5px] font-extrabold uppercase tracking-[0.04em] text-white hover:bg-[#0A0A0A] transition-colors"
            >
              <span>Login to Continue</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const fallbackPlan = user?.plan || (user?.is_paid ? "unlimited" : "free");
  const currentPlan = billing?.current_plan || {
    plan: fallbackPlan,
    plan_name:
      fallbackPlan === "unlimited"
        ? "Unlimited Plan"
        : fallbackPlan === "basic"
          ? "Basic Plan"
          : "Free Plan",
    price_usd: fallbackPlan === "unlimited" ? 3 : fallbackPlan === "basic" ? 1 : 0,
    max_birthdays: user?.max_birthdays ?? 1,
    plan_expires_at: user?.plan_expires_at || null,
    used_birthdays: 0,
  };

  const billingAccount = billing?.billing_account || {
    username: user?.username || "—",
    email: user?.email || "—",
    default_method:
      currentPlan.plan === "free" ? "Free Tier" : "Demo / Test Mode",
  };

  const history = Array.isArray(billing?.history) ? billing.history : [];
  const isUnlimited =
    currentPlan.max_birthdays === -1 || currentPlan.plan === "unlimited";
  const maxSlots = currentPlan.max_birthdays;
  const usedSlots = Number(currentPlan.used_birthdays || 0);
  const usagePercent = isUnlimited
    ? 100
    : Math.min(100, Math.round((usedSlots / Math.max(1, maxSlots)) * 100));

  const watermarkWord = isUnlimited
    ? "UNLM"
    : currentPlan.plan === "basic"
      ? "BASIC"
      : "FREE";

  const expiryText =
    currentPlan.plan !== "free" && currentPlan.plan_expires_at
      ? `Valid until ${formatBillingDate(currentPlan.plan_expires_at)}`
      : "No yearly charge · Upgrade anytime";

  return (
    <div className="hero-canvas relative min-h-screen w-full overflow-hidden text-[#0A0A0A] flex flex-col">
      {BILLING_DOTS.map((dot, idx) => (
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

      {/* Faint Background Wordmark matching Company / Steps pages */}
      <span
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 font-display uppercase text-[#F91001]/[0.035] leading-none whitespace-nowrap select-none z-0"
        style={{ fontSize: "min(24vw, 34vh)", letterSpacing: "0.04em" }}
      >
        BILLING
      </span>

      <Navbar />

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 sm:px-10 pt-7 sm:pt-9 pb-16 flex flex-col gap-6">
        {/* Header Bar */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0A0A0A]/15 bg-white px-3.5 py-1 text-[11.5px] font-extrabold text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
              >
                <span aria-hidden="true">&larr;</span>
                <span>Home</span>
              </Link>

              <span className="inline-flex items-center gap-2 rounded-full bg-[#F91001] px-3.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-white" />
                Account &middot; Billing
              </span>
            </div>

            <h1 className="mt-3 text-[34px] sm:text-[46px] font-extrabold tracking-[-0.03em] leading-[1.05] text-[#0A0A0A]">
              My{" "}
              <span className="font-display font-normal uppercase tracking-[0.02em] text-[#F91001]">
                Billing
              </span>
            </h1>
          </div>

          <p className="max-w-sm text-[13.5px] sm:text-[14px] font-medium text-[#3F3F3F] leading-relaxed">
            Yearly plan status, birthday reminder slots, and printable invoices.
          </p>
        </header>

        {/* Post-Upgrade Confirmation Banner */}
        {upgradeBanner && (
          <div
            role="status"
            className="rounded-2xl bg-[#0A0A0A] px-5 py-4 text-white shadow-[0_14px_30px_rgba(10,10,10,0.12)] flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F91001] text-white">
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
                <p className="text-[14px] font-extrabold">{upgradeBanner.message}</p>
                {upgradeBanner.invoiceId && (
                  <p className="text-[12px] font-medium text-white/70">
                    Invoice {upgradeBanner.invoiceId} saved below — print it anytime.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setUpgradeBanner(null)}
              className="rounded-full border border-white/25 px-3.5 py-1 text-[11px] font-bold text-white/85 cursor-pointer hover:border-white hover:text-white transition-colors"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Inline Error Banner */}
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-[#F91001]/30 bg-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-[13.5px] font-semibold text-[#c6281c]"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={fetchBilling}
              className="rounded-full bg-[#F91001] px-4 py-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer hover:bg-[#0A0A0A] transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Asymmetric Editorial Top Row: Dark Membership Pass (7 cols) + Account Ledger (5 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          {/* Dark Membership Pass Card (matches HowItWorks Card 05 & Company Card) */}
          <section
            aria-label="Current plan and usage"
            className="lg:col-span-7 relative overflow-hidden rounded-[26px] bg-[#0A0A0A] p-7 sm:p-9 text-white shadow-[0_18px_40px_rgba(10,10,10,0.14)] flex flex-col justify-between gap-7"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-3 -bottom-8 font-display text-[135px] sm:text-[165px] leading-none text-[#F91001]/20 select-none"
            >
              {watermarkWord}
            </span>

            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center rounded-full bg-[#F91001] px-3.5 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.07em] text-white">
                  Active Plan
                </span>

                <div className="flex items-baseline gap-1">
                  <span className="font-display text-[36px] leading-none text-white">
                    ${currentPlan.price_usd}
                  </span>
                  <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-white/60">
                    / yr
                  </span>
                </div>
              </div>

              <h2 className="mt-4 text-[26px] sm:text-[32px] font-extrabold tracking-[-0.025em] text-white">
                {currentPlan.plan_name}
              </h2>
              <p className="mt-1 text-[13px] font-medium text-white/65">
                {expiryText}
              </p>

              {/* Compact Editorial Stat Tiles inside Dark Card */}
              <div className="mt-6 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-white/12 bg-[#161616] px-4 py-3">
                  <span className="block text-[9.5px] font-bold uppercase tracking-[0.08em] text-white/55">
                    Saved
                  </span>
                  <span className="mt-1 block font-display text-[26px] leading-none text-white">
                    {loading && !billing ? "—" : usedSlots}
                  </span>
                </div>

                <div className="rounded-2xl border border-white/12 bg-[#161616] px-4 py-3">
                  <span className="block text-[9.5px] font-bold uppercase tracking-[0.08em] text-white/55">
                    Limit
                  </span>
                  <span className="mt-1 block font-display text-[26px] leading-none text-[#F91001]">
                    {isUnlimited ? "∞" : maxSlots}
                  </span>
                </div>

                <div className="rounded-2xl border border-white/12 bg-[#161616] px-4 py-3">
                  <span className="block text-[9.5px] font-bold uppercase tracking-[0.08em] text-white/55">
                    Cycle
                  </span>
                  <span className="mt-1 block font-display text-[22px] leading-none text-white">
                    1 YR
                  </span>
                </div>
              </div>

              {/* Minimal Hairline Progress Meter */}
              <div
                className="mt-4 h-[3px] w-full rounded-full bg-white/15 overflow-hidden"
                role="progressbar"
                aria-valuenow={usagePercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Birthday reminder slots used"
              >
                <div
                  className="h-full bg-[#F91001] transition-all duration-500"
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center gap-3">
              <Link
                to="/pricing"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] hover:bg-[#F91001] hover:text-white transition-colors"
              >
                <span>{isUnlimited ? "Change Plan" : "Upgrade Plan"}</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>

              <Link
                to="/reminders"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-3 text-[12px] font-extrabold uppercase tracking-[0.04em] text-white hover:bg-white/10 transition-colors"
              >
                <span>My Reminders</span>
              </Link>
            </div>
          </section>

          {/* Editorial Payment Details Card */}
          <section
            aria-label="Payment details"
            className="lg:col-span-5 rounded-[26px] border-[1.5px] border-[#0A0A0A]/10 bg-white/95 p-7 sm:p-8 shadow-[0_14px_34px_rgba(10,10,10,0.04)] flex flex-col justify-between gap-6"
          >
            <div>
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
                  Billing Account
                </h2>
                <span className="rounded-full border border-[#0A0A0A]/15 bg-[#f8f6f3] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#0A0A0A]">
                  USD Annual
                </span>
              </div>

              <dl className="mt-6 space-y-4">
                <div className="border-b border-dashed border-[#0A0A0A]/15 pb-3">
                  <dt className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                    Account Holder
                  </dt>
                  <dd className="mt-1 text-[15px] font-extrabold text-[#0A0A0A]">
                    {billingAccount.username}
                  </dd>
                </div>

                <div className="border-b border-dashed border-[#0A0A0A]/15 pb-3">
                  <dt className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                    Billing Email
                  </dt>
                  <dd className="mt-1 text-[14px] font-bold text-[#0A0A0A] break-all">
                    {billingAccount.email}
                  </dd>
                </div>

                <div>
                  <dt className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                    Payment Method
                  </dt>
                  <dd className="mt-1 text-[14px] font-extrabold text-[#0A0A0A]">
                    {billingAccount.default_method}
                  </dd>
                </div>
              </dl>
            </div>

            <p className="border-t border-[#0A0A0A]/10 pt-3.5 text-[12px] font-semibold text-[#6E665F]">
              All plans are billed once per year in USD.
            </p>
          </section>
        </div>

        {/* Full-Width Editorial Invoice Ledger */}
        <section
          aria-label="Payment history"
          className="rounded-[26px] border-[1.5px] border-[#0A0A0A]/10 bg-white/95 p-6 sm:p-8 shadow-[0_14px_34px_rgba(10,10,10,0.04)]"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[#0A0A0A]/10">
            <h2 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0A0A0A]">
              Payment History
            </h2>

            <span className="text-[11.5px] font-extrabold uppercase tracking-[0.06em] text-[#6E665F]">
              {history.length} {history.length === 1 ? "invoice" : "invoices"}
            </span>
          </div>

          {loading && !billing ? (
            <div className="py-12 text-center text-[13.5px] font-semibold text-[#6E665F]">
              Loading invoices...
            </div>
          ) : history.length === 0 ? (
            <div className="py-10 px-4 text-center flex flex-col items-center">
              <p className="text-[15px] font-extrabold text-[#0A0A0A]">
                {currentPlan.plan === "free"
                  ? "No payments yet — you're enjoying the Free Plan!"
                  : "No invoices recorded yet."}
              </p>
              <Link
                to="/pricing"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#F91001] px-6 py-2.5 text-[12px] font-extrabold uppercase tracking-[0.04em] text-white hover:bg-[#0A0A0A] transition-colors"
              >
                <span>View Pricing</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          ) : (
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[740px] border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-dashed border-[#0A0A0A]/15 text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#8a827b]">
                    <th className="py-3 pr-4">Invoice</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 pr-4">Plan</th>
                    <th className="py-3 pr-4">Amount</th>
                    <th className="py-3 pr-4">Method</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed divide-[#0A0A0A]/12">
                  {history.map((item) => {
                    const statusKey = String(item.status || "PAID").toUpperCase();
                    const statusClasses =
                      STATUS_BADGE_CLASSES[statusKey] ||
                      STATUS_BADGE_CLASSES.PAID;
                    return (
                      <tr key={item.id || item.invoice_id}>
                        <td
                          className="py-4 pr-4 font-bold text-[#0A0A0A] whitespace-nowrap"
                          style={{
                            fontFamily:
                              '"Courier New", ui-monospace, SFMono-Regular, Menlo, monospace',
                          }}
                        >
                          {item.invoice_id}
                        </td>
                        <td className="py-4 pr-4 font-medium text-[#525252] whitespace-nowrap">
                          {formatBillingDate(item.created_at)}
                        </td>
                        <td className="py-4 pr-4 font-extrabold text-[#0A0A0A] whitespace-nowrap">
                          {item.plan_name}
                        </td>
                        <td className="py-4 pr-4 font-extrabold text-[#0A0A0A] whitespace-nowrap">
                          ${Number(item.amount_usd || 0).toFixed(2)}
                        </td>
                        <td className="py-4 pr-4 font-medium text-[#525252] whitespace-nowrap">
                          {item.payment_method}
                        </td>
                        <td className="py-4 pr-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em] ${statusClasses}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                statusKey === "PAID"
                                  ? "bg-[#F91001]"
                                  : "bg-current"
                              }`}
                            />
                            {statusKey}
                          </span>
                        </td>
                        <td className="py-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setIsUpgradePrompt(false);
                              setSelectedInvoice(item);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0A0A] px-4 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-white cursor-pointer hover:bg-[#F91001] transition-colors"
                          >
                            <svg
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M6 9V2h12v7" />
                              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                              <rect x="6" y="14" width="12" height="8" />
                            </svg>
                            <span>Print Invoice</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      <ReceiptModal
        isOpen={Boolean(selectedInvoice)}
        onClose={handleCloseInvoiceModal}
        reminder={selectedInvoice}
        user={user}
        mode="invoice"
        billingAccount={billingAccount}
        showSkip={isUpgradePrompt}
      />
    </div>
  );
}

export default BillingPage;
