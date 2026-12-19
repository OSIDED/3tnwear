import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "../../lib/supabaseClient.js";
import { useAuthStore } from "../../store/authStore.js";
import { logAction } from "../../lib/audit.js";
import { ADMIN_PATH } from "../../lib/config.js";
import Turnstile from "../../components/ui/Turnstile.jsx";
import PasswordInput from "../../components/ui/PasswordInput.jsx";

// Three stages: password -> (first time) enroll TOTP -> verify TOTP code.
export default function AdminLogin() {
  const nav = useNavigate();
  const { signIn, load, session, profile, aal, ready, isStaff, signOut } =
    useAuthStore();
  const [stage, setStage] = useState("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [enroll, setEnroll] = useState(null); // { id, qr, secret }
  const [factorId, setFactorId] = useState(null);
  const [err, setErr] = useState("");
  const [fails, setFails] = useState(0);
  const [captcha, setCaptcha] = useState(null);
  const [busy, setBusy] = useState(false);

  // Already fully authenticated -> straight to dashboard.
  useEffect(() => {
    if (ready && session && isStaff() && aal === "aal2")
      nav(ADMIN_PATH, { replace: true });
  }, [ready, session, profile, aal]); // eslint-disable-line

  // Signed in with password only: move on to the MFA stage.
  useEffect(() => {
    if (!ready || !session || stage !== "password") return;
    if (!isStaff()) return;
    startMfa();
  }, [ready, session, profile]); // eslint-disable-line

  async function startMfa() {
    const { data } = await supabase.auth.mfa.listFactors();
    const verified = data?.totp?.find((f) => f.status === "verified");
    if (verified) {
      setFactorId(verified.id);
      setStage("verify");
      return;
    }
    // Remove any half-finished enrollments before starting a new one.
    for (const f of data?.totp ?? [])
      await supabase.auth.mfa.unenroll({ factorId: f.id });
    const { data: e, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "3TN admin",
    });
    if (error) return setErr("Could not start two-factor setup.");
    setEnroll({ id: e.id, qr: e.totp.qr_code, secret: e.totp.secret });
    setFactorId(e.id);
    setStage("enroll");
  }

  async function onPassword(ev) {
    ev.preventDefault();
    setErr("");
    setBusy(true);
    const { data: auth, error } = await signIn(
      email.trim(),
      password,
      captcha || undefined,
    );
    setBusy(false);
    if (error) {
      setFails((n) => n + 1);
      setCaptcha(null);
      return setErr("Invalid email or password."); // generic on purpose
    }
    const { data } = await supabase
      .from("profiles")
      .select("role,disabled")
      .eq("id", auth.user.id)
      .maybeSingle();
    if (!data || data.disabled || data.role === "customer") {
      await signOut();
      return setErr("This account does not have admin access.");
    }
    await logAction("login", "auth", null);
  }

  async function onVerify(ev) {
    ev.preventDefault();
    setErr("");
    setBusy(true);
    const { error } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: code.trim(),
    });
    setBusy(false);
    if (error) return setErr("That code did not work. Try the latest code.");
    const { data } = await supabase.auth.getSession();
    await load(data.session);
    nav(ADMIN_PATH, { replace: true });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900 px-5">
      <Helmet>
        <title>Sign in</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>
      <div className="w-full max-w-sm rounded-card bg-white p-8">
        <p className="font-display text-2xl font-extrabold tracking-[0.18em]">
          3TN
        </p>
        <p className="eyebrow mt-1 text-brand-blue">Admin</p>

        {stage === "password" && (
          <form onSubmit={onPassword} className="mt-6 space-y-4">
            <input
              className="field"
              type="email"
              placeholder="Email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <PasswordInput
              placeholder="Password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {fails >= 3 && <Turnstile onToken={setCaptcha} />}
            {err && (
              <p role="alert" className="text-sm text-red-600">
                {err}
              </p>
            )}
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}

        {stage === "enroll" && enroll && (
          <form onSubmit={onVerify} className="mt-6 space-y-4">
            <p className="text-sm">
              Two-factor authentication is required. Scan this code with an
              authenticator app (Google Authenticator, Authy, 1Password), then
              enter the 6-digit code.
            </p>
            <img
              src={enroll.qr}
              alt="Two-factor QR code"
              className="mx-auto h-44 w-44"
            />
            <p className="break-all text-center text-xs text-navy-800/60">
              Or enter manually: {enroll.secret}
            </p>
            <input
              className="field text-center tracking-[0.4em]"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
            {err && (
              <p role="alert" className="text-sm text-red-600">
                {err}
              </p>
            )}
            <button className="btn-primary w-full" disabled={busy}>
              Confirm and continue
            </button>
          </form>
        )}

        {stage === "verify" && (
          <form onSubmit={onVerify} className="mt-6 space-y-4">
            <p className="text-sm">
              Enter the 6-digit code from your authenticator app.
            </p>
            <input
              className="field text-center tracking-[0.4em]"
              inputMode="numeric"
              maxLength={6}
              placeholder="000000"
              autoFocus
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
            {err && (
              <p role="alert" className="text-sm text-red-600">
                {err}
              </p>
            )}
            <button className="btn-primary w-full" disabled={busy}>
              Verify
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
