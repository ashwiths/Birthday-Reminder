import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "../context/AuthContext.jsx";

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
const IS_GOOGLE_CONFIGURED =
  Boolean(GOOGLE_CLIENT_ID) &&
  GOOGLE_CLIENT_ID !== "your_google_client_id_here";

function AuthPage() {
  const { login, signup, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isLogin = mode === "login";

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (isLogin) {
      if (!identifier.trim() || !password) {
        setError("Please enter your username/email and password.");
        return;
      }
    } else {
      if (!username.trim() || !email.trim() || !password) {
        setError("Please fill in all fields.");
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isLogin) {
        await login({ identifier: identifier.trim(), password });
      } else {
        await signup({
          username: username.trim(),
          email: email.trim(),
          password,
        });
      }
      navigate("/");
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        "Unable to reach the server. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");
    const credential = credentialResponse?.credential;
    if (!credential) {
      setError("Google did not return a valid credential. Please try again.");
      return;
    }

    setSubmitting(true);
    try {
      await loginWithGoogle(credential);
      navigate("/");
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        "Google Sign-In failed. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleError = () => {
    setError("Google Sign-In failed. Please try again.");
  };

  return (
    <div className="min-h-screen w-full bg-[#f8f6f3] text-[#0A0A0A] flex flex-col px-6 sm:px-10 py-6 sm:py-8">
      {/* Top-Left Back Link */}
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border-[1.5px] border-[#0A0A0A]/20 bg-white/80 px-4 py-2 text-[13px] font-bold text-[#0A0A0A] hover:border-[#0A0A0A] transition-colors"
        >
          <span aria-hidden="true">&larr;</span>
          <span>Back to Home</span>
        </Link>

        <Link
          to="/"
          title="Birthday Reminder"
          className="inline-flex flex-col items-center leading-none"
        >
          <span className="font-logo font-black text-[18px] tracking-[0.04em] text-[#0A0A0A] leading-none">
            ENJOY
          </span>
          <span
            className="mt-[2px] inline-block h-[5px] w-[5px] rounded-full bg-[#e5392d]"
            style={{ transform: "translateX(-2px)" }}
          />
        </Link>
      </div>

      {/* Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-[440px] rounded-[28px] border border-[#0A0A0A]/10 bg-white p-7 sm:p-9 shadow-[0_20px_50px_rgba(10,10,10,0.06)]">
          <div className="text-center">
            <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-[-0.02em] leading-tight text-[#0A0A0A]">
              {isLogin ? "Welcome Back" : "Create Account"}
            </h1>
            <p className="mt-2 text-[14px] font-medium text-[#525252]">
              {isLogin
                ? "Sign in to manage your birthday reminders."
                : "Start with 4 free reminders on Email or WhatsApp."}
            </p>
          </div>

          {/* Login / Sign Up Toggle Tabs */}
          <div
            className="mt-6 grid grid-cols-2 rounded-full bg-[#f8f6f3] p-1 border border-[#0A0A0A]/10"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              onClick={() => switchMode("login")}
              className={
                isLogin
                  ? "rounded-full bg-[#0A0A0A] py-2.5 text-[13px] font-extrabold tracking-[0.02em] text-white cursor-pointer transition-colors"
                  : "rounded-full bg-transparent py-2.5 text-[13px] font-bold tracking-[0.02em] text-[#525252] cursor-pointer hover:text-[#0A0A0A] transition-colors"
              }
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              onClick={() => switchMode("signup")}
              className={
                !isLogin
                  ? "rounded-full bg-[#0A0A0A] py-2.5 text-[13px] font-extrabold tracking-[0.02em] text-white cursor-pointer transition-colors"
                  : "rounded-full bg-transparent py-2.5 text-[13px] font-bold tracking-[0.02em] text-[#525252] cursor-pointer hover:text-[#0A0A0A] transition-colors"
              }
            >
              Sign Up
            </button>
          </div>

          {/* Inline Error Message */}
          {error && (
            <div
              role="alert"
              className="mt-5 rounded-2xl border border-[#e5392d]/30 bg-[#e5392d]/8 px-4 py-3 text-[13px] font-semibold text-[#c6281c]"
            >
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {isLogin ? (
              <div>
                <label
                  htmlFor="login-identifier"
                  className="block text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] mb-1.5"
                >
                  Username or Email
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="alex or alex@example.com"
                  className="w-full rounded-full border-[1.5px] border-[#0A0A0A]/20 bg-[#f8f6f3] px-5 py-3 text-[14px] font-medium text-[#0A0A0A] placeholder:text-[#8a8a8a] focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            ) : (
              <>
                <div>
                  <label
                    htmlFor="signup-username"
                    className="block text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] mb-1.5"
                  >
                    Full Name / Username
                  </label>
                  <input
                    id="signup-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Alex Kumar"
                    className="w-full rounded-full border-[1.5px] border-[#0A0A0A]/20 bg-[#f8f6f3] px-5 py-3 text-[14px] font-medium text-[#0A0A0A] placeholder:text-[#8a8a8a] focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] mb-1.5"
                  >
                    Email
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full rounded-full border-[1.5px] border-[#0A0A0A]/20 bg-[#f8f6f3] px-5 py-3 text-[14px] font-medium text-[#0A0A0A] placeholder:text-[#8a8a8a] focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[12px] font-extrabold uppercase tracking-[0.04em] text-[#0A0A0A] mb-1.5"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isLogin ? "Enter your password" : "At least 6 characters"}
                className="w-full rounded-full border-[1.5px] border-[#0A0A0A]/20 bg-[#f8f6f3] px-5 py-3 text-[14px] font-medium text-[#0A0A0A] placeholder:text-[#8a8a8a] focus:border-[#0A0A0A] focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#e5392d] px-6 py-3.5 text-[13.5px] font-extrabold tracking-[0.04em] text-white uppercase cursor-pointer hover:bg-[#cc2e23] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? (
                <span>{isLogin ? "Logging in..." : "Creating Account..."}</span>
              ) : (
                <>
                  <span>{isLogin ? "Login" : "Create Account"}</span>
                  <span aria-hidden="true">&rarr;</span>
                </>
              )}
            </button>
          </form>

          {/* OR Divider */}
          <div className="my-5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-[#0A0A0A]/12" />
            <span className="text-[11px] font-extrabold tracking-[0.08em] text-[#737373] uppercase">
              OR
            </span>
            <span className="h-px flex-1 bg-[#0A0A0A]/12" />
          </div>

          {/* Google OAuth Button / Unconfigured Hint */}
          {IS_GOOGLE_CONFIGURED ? (
            <div className="flex justify-center w-full">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                text="continue_with"
                shape="pill"
                size="large"
                theme="outline"
                width="336"
              />
            </div>
          ) : (
            <div className="rounded-full border-[1.5px] border-dashed border-[#0A0A0A]/20 bg-[#f8f6f3] px-5 py-2.5 text-center text-[12px] font-semibold text-[#525252]">
              Set <code className="font-bold text-[#0A0A0A]">VITE_GOOGLE_CLIENT_ID</code> in{" "}
              <code className="font-bold text-[#0A0A0A]">frontend/.env</code> to enable
              Continue with Google.
            </div>
          )}

          <p className="mt-6 text-center text-[13px] font-medium text-[#525252]">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => switchMode(isLogin ? "signup" : "login")}
              className="font-extrabold text-[#e5392d] hover:underline cursor-pointer"
            >
              {isLogin ? "Sign Up" : "Login"}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}

export default AuthPage;
