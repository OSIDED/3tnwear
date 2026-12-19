import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient.js";
import { useAuthStore } from "../store/authStore.js";
import { useWishlistStore } from "../store/wishlistStore.js";
import { useProducts } from "../hooks/useData.js";
import { formatPrice } from "../lib/format.js";
import { submitPublicForm } from "../lib/forms.js";
import { toast, confirmDialog } from "../store/uiStore.js";
import PageHead from "../components/ui/PageHead.jsx";
import ProductCard from "../components/shop/ProductCard.jsx";
import Turnstile from "../components/ui/Turnstile.jsx";
import PasswordInput from "../components/ui/PasswordInput.jsx";

// Turn Supabase sign-up errors into something a customer can act on.
// The raw message is appended only while developing (npm run dev), to help diagnose setup problems.
function signUpMessage(error) {
  const code = error.code || "";
  const text = (error.message || "").toLowerCase();
  let msg = "Could not create the account. Please try again.";
  if (code === "weak_password" || text.includes("password"))
    msg = error.message;
  else if (
    code === "user_already_exists" ||
    text.includes("already registered")
  )
    msg = "An account with this email already exists. Try signing in instead.";
  else if (code === "email_address_invalid" || text.includes("invalid"))
    msg = "Please use a valid email address.";
  else if (code.includes("rate_limit") || text.includes("rate limit"))
    msg =
      "Too many sign-up emails have been sent. Please wait a few minutes and try again.";
  else if (text.includes("captcha"))
    msg = "Verification failed. Please try again.";
  else if (text.includes("database error"))
    msg = "We could not finish setting up your account. Please contact us.";
  return import.meta.env.DEV
    ? `${msg} [${code || "error"}: ${error.message}]`
    : msg;
}

function AuthForm() {
  const { signIn, signUp } = useAuthStore();
  const [mode, setMode] = useState("in");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [msg, setMsg] = useState("");
  const [token, setToken] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setMsg("");
    if (mode === "in") {
      const { error } = await signIn(f.email, f.password, token || undefined);
      if (error) setMsg("Invalid email or password.");
    } else {
      if (f.password.length < 10)
        return setMsg("Use at least 10 characters for your password.");
      const { data, error } = await signUp(
        f.email.trim(),
        f.password,
        f.name,
        token || undefined,
      );
      if (error) return setMsg(signUpMessage(error));
      setMsg(
        data?.session
          ? "Account created. You are signed in."
          : "Account created. Check your email to verify it, then sign in.",
      );
    }
  }
  async function google() {
    setMsg("");
    const next = new URLSearchParams(window.location.search).get("next");
    const back = `${window.location.origin}/account${next && /^\/(?!\/)[\w\-/]*$/.test(next) ? `?next=${encodeURIComponent(next)}` : ""}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: back },
    });
    if (error)
      setMsg(
        "Google sign-in is not available right now. Please use your email and password.",
      );
  }
  return (
    <form onSubmit={submit} className="mx-auto mt-8 max-w-sm space-y-4">
      <button
        type="button"
        onClick={google}
        className="btn-outline flex w-full items-center justify-center gap-3 text-navy-800"
      >
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.6z"
          />
          <path
            fill="#FBBC05"
            d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"
          />
        </svg>
        Continue with Google
      </button>
      <p className="text-center text-xs text-navy-800/50">or use your email</p>
      {mode === "up" && (
        <input
          className="field"
          placeholder="Full name"
          value={f.name}
          onChange={set("name")}
          required
        />
      )}
      <input
        className="field"
        type="email"
        placeholder="Email"
        value={f.email}
        onChange={set("email")}
        required
        autoComplete="username"
      />
      <PasswordInput
        placeholder="Password"
        value={f.password}
        onChange={set("password")}
        required
        autoComplete={mode === "in" ? "current-password" : "new-password"}
      />
      <Turnstile onToken={setToken} />
      {msg && (
        <p role="status" className="text-sm text-brand-blue">
          {msg}
        </p>
      )}
      <button className="btn-primary w-full">
        {mode === "in" ? "Sign in" : "Create account"}
      </button>
      <button
        type="button"
        className="w-full text-xs underline"
        onClick={() => setMode(mode === "in" ? "up" : "in")}
      >
        {mode === "in"
          ? "New here? Create an account"
          : "Have an account? Sign in"}
      </button>
    </form>
  );
}

export default function Account() {
  const { session, profile, ready, signOut } = useAuthStore();
  const ids = useWishlistStore((s) => s.ids);
  const { data: products = [] } = useProducts();
  const [tab, setTab] = useState("orders");
  const uid = session?.user?.id;
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const next = sp.get("next");
  const safeNext = next && /^\/(?!\/)[\w\-/]*$/.test(next) ? next : null; // internal paths only
  // After signing in, continue to where the visitor was going (for example checkout).
  useEffect(() => {
    if (ready && session && safeNext) nav(safeNext, { replace: true });
  }, [ready, session, safeNext]); // eslint-disable-line

  // Always fetch fresh (a cached empty list must never hide a new order) and show real errors.
  const {
    data: orders = [],
    error: ordersError,
    isLoading: ordersLoading,
  } = useQuery({
    queryKey: ["account", "orders", uid],
    enabled: !!uid,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(
          "order_number,status,total,created_at,order_items(name,size,color,quantity)",
        )
        .eq("user_id", uid)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: addresses = [], refetch } = useQuery({
    queryKey: ["account", "addresses", uid],
    enabled: !!uid,
    queryFn: async () =>
      (await supabase.from("addresses").select("*").eq("user_id", uid)).data ??
      [],
  });
  const [addr, setAddr] = useState({
    label: "",
    region: "",
    town: "",
    address: "",
  });

  async function addAddress(e) {
    e.preventDefault();
    await supabase.from("addresses").insert({ ...addr, user_id: uid });
    setAddr({ label: "", region: "", town: "", address: "" });
    refetch();
  }
  async function requestDeletion() {
    if (
      !(await confirmDialog(
        "Request deletion of your account and personal data?",
        { confirmLabel: "Request deletion" },
      ))
    )
      return;
    const r = await submitPublicForm("contact", {
      name: profile?.full_name || "Customer",
      email: session.user.email,
      message:
        "ACCOUNT DELETION REQUEST: please delete my account and personal data.",
    });
    toast(r.ok ? "Request sent. We will confirm by email." : r.error);
  }

  if (!ready) return null;
  return (
    <section className="mx-auto max-w-4xl px-5 py-16">
      <PageHead title="Account" />
      <h1 className="section-title">
        My <span className="text-brand-blue">Account</span>
      </h1>
      {!session ? (
        <>
          {safeNext === "/checkout" && (
            <p className="mt-4 text-sm text-brand-blue">
              Please sign in or create an account to place your order. Your bag
              is saved.
            </p>
          )}
          <AuthForm />
        </>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-3 border-b border-navy-800/10 pb-3 text-xs font-semibold uppercase tracking-widest">
            {["orders", "addresses", "wishlist"].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={tab === t ? "text-brand-blue" : "text-navy-800/50"}
              >
                {t}
              </button>
            ))}
            <button className="ml-auto text-navy-800/50" onClick={signOut}>
              Sign out
            </button>
          </div>

          {tab === "orders" &&
            (ordersError ? (
              <p role="alert" className="py-10 text-sm text-red-600">
                Could not load your orders
                {import.meta.env.DEV
                  ? `: ${ordersError.message}`
                  : ". Please refresh."}
              </p>
            ) : ordersLoading ? (
              <p className="py-10 text-sm">Loading…</p>
            ) : orders.length === 0 ? (
              <p className="py-10 text-sm text-navy-800/60">No orders yet.</p>
            ) : (
              <ul className="mt-6 space-y-4">
                {orders.map((o) => (
                  <li
                    key={o.order_number}
                    className="rounded-card border border-navy-800/10 bg-white/90 p-5 text-sm"
                  >
                    <p className="flex justify-between">
                      <strong>{o.order_number}</strong>
                      <span className="capitalize">{o.status}</span>
                    </p>
                    <p className="mt-1 text-navy-800/60">
                      {(o.order_items ?? [])
                        .map((i) => `${i.name} × ${i.quantity}`)
                        .join(", ")}
                    </p>
                    <p className="mt-1 font-semibold">{formatPrice(o.total)}</p>
                  </li>
                ))}
              </ul>
            ))}

          {tab === "addresses" && (
            <div className="mt-6 space-y-4">
              {addresses.map((a) => (
                <p key={a.id} className="rounded-2xl bg-white/90 p-4 text-sm">
                  {[a.label, a.address, a.town, a.region]
                    .filter(Boolean)
                    .join(", ")}
                </p>
              ))}
              <form onSubmit={addAddress} className="grid gap-3 sm:grid-cols-2">
                {["label", "region", "town", "address"].map((k) => (
                  <input
                    key={k}
                    className="field"
                    placeholder={k[0].toUpperCase() + k.slice(1)}
                    value={addr[k]}
                    onChange={(e) => setAddr({ ...addr, [k]: e.target.value })}
                  />
                ))}
                <button className="btn-primary sm:col-span-2">
                  Save address
                </button>
              </form>
            </div>
          )}

          {tab === "wishlist" &&
            (ids.length === 0 ? (
              <p className="py-10 text-sm text-navy-800/60">
                Nothing saved yet.{" "}
                <Link to="/shop" className="underline">
                  Browse
                </Link>
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
                {products
                  .filter((p) => ids.includes(p.id))
                  .map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
              </div>
            ))}

          <button
            onClick={requestDeletion}
            className="mt-14 text-xs text-navy-800/50 underline"
          >
            Request account deletion
          </button>
        </>
      )}
    </section>
  );
}
