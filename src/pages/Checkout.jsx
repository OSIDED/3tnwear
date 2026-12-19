import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { checkoutSchema } from "../lib/validators.js";
import { useCartStore } from "../store/cartStore.js";
import { useDeliveryZones } from "../hooks/useData.js";
import { useAuthStore } from "../store/authStore.js";
import { supabase } from "../lib/supabaseClient.js";
import { formatPrice } from "../lib/format.js";
import { PAYSTACK_PUBLIC_KEY } from "../lib/config.js";
import PageHead from "../components/ui/PageHead.jsx";
import Turnstile from "../components/ui/Turnstile.jsx";

let paystackScript;
const loadPaystack = () => {
  if (window.PaystackPop) return Promise.resolve();
  paystackScript ??= new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://js.paystack.co/v2/inline.js";
    s.onload = res;
    s.onerror = rej;
    document.head.appendChild(s);
  });
  return paystackScript;
};

export default function Checkout() {
  const nav = useNavigate();
  const { session, profile, ready } = useAuthStore();
  const { items, promoCode, setPromo, clear } = useCartStore();
  const { data: zones = [] } = useDeliveryZones();
  const [quote, setQuote] = useState(null);
  const [err, setErr] = useState("");
  const [token, setToken] = useState(null);
  const [promoInput, setPromoInput] = useState(promoCode);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { deliveryMethod: "delivery" },
  });
  // The account's email is used for the order, so it always appears under "My orders".
  useEffect(() => {
    if (session?.user?.email) setValue("email", session.user.email);
    if (profile?.full_name) setValue("fullName", profile.full_name);
  }, [session?.user?.email, profile?.full_name]); // eslint-disable-line
  const method = watch("deliveryMethod");
  const region = watch("region");

  const regions = useMemo(
    () => [
      ...new Set(
        zones
          .filter((z) => z.is_pickup === (method === "pickup"))
          .map((z) => z.region),
      ),
    ],
    [zones, method],
  );
  // Items only carry IDs and quantities: the server re-reads every price.
  const lines = items.map((i) => ({
    productId: i.productId,
    variantId: i.variantId,
    quantity: i.qty,
  }));

  // Ask the server for authoritative totals (never calculated in the browser).
  useEffect(() => {
    if (!supabase || items.length === 0) return undefined;
    const t = setTimeout(async () => {
      const { data } = await supabase.functions.invoke("create-checkout", {
        body: {
          action: "quote",
          items: lines,
          promoCode,
          deliveryMethod: method,
          region,
        },
      });
      setQuote(data?.error ? { error: data.error } : data);
    }, 300);
    return () => clearTimeout(t);
  }, [JSON.stringify(lines), promoCode, method, region]); // eslint-disable-line

  async function onSubmit(v) {
    setErr("");
    const { data, error } = await supabase.functions.invoke("create-checkout", {
      body: {
        action: "create",
        items: lines,
        promoCode,
        customer: v,
        captchaToken: token,
      },
    });
    if (error || data?.error) {
      // supabase.functions.invoke hides the server's message on non-2xx replies: read it from the response.
      let detail = data?.error;
      try {
        detail ||= (await error?.context?.json?.())?.error;
      } catch {
        /* no body */
      }
      if (error?.context?.status === 401)
        return setErr("Please sign in again to place your order.");
      return setErr(
        detail ||
          `We could not start your payment. Please try again.${import.meta.env.DEV && error ? ` [${error.message}]` : ""}`,
      );
    }
    try {
      await loadPaystack();
    } catch {
      return setErr(
        "Could not load the payment window. Check your connection.",
      );
    }
    const pop = new window.PaystackPop();
    pop.resumeTransaction(data.access_code, {
      onSuccess: () => {
        clear();
        nav(
          `/order/confirmation?reference=${encodeURIComponent(data.reference)}`,
        );
      },
      onCancel: () =>
        setErr(
          "Payment was not completed. Your order is saved as pending for 24 hours.",
        ),
    });
  }

  if (ready && !session)
    return <Navigate to="/account?next=/checkout" replace />;
  if (!ready) return null;
  if (items.length === 0) {
    return (
      <section className="px-5 py-32 text-center">
        <p>Your bag is empty.</p>
        <Link to="/shop" className="btn-primary mt-8">
          Shop
        </Link>
      </section>
    );
  }
  const F = ({ name, label, ...p }) => (
    <label className="block text-xs font-medium">
      {label}
      <input {...register(name)} className="field mt-1" {...p} />
      {errors[name] && (
        <span className="mt-1 block text-red-600">{errors[name].message}</span>
      )}
    </label>
  );

  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_380px]">
      <PageHead title="Checkout" />
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <h1 className="section-title">
          Check<span className="text-brand-blue">out</span>
        </h1>
        <F name="fullName" label="Full name" autoComplete="name" />
        <div className="grid gap-4 sm:grid-cols-2">
          <F
            name="email"
            label="Email (your account email)"
            type="email"
            autoComplete="email"
            readOnly
          />
          <F
            name="phone"
            label="Phone (0XXXXXXXXX or +233…)"
            type="tel"
            autoComplete="tel"
          />
        </div>
        <fieldset className="flex gap-3">
          {["delivery", "pickup"].map((m) => (
            <label
              key={m}
              className={`flex-1 cursor-pointer rounded-2xl border p-4 text-center text-sm font-semibold capitalize ${method === m ? "border-brand-blue bg-brand-blue/5" : "border-navy-800/15"}`}
            >
              <input
                type="radio"
                value={m}
                {...register("deliveryMethod")}
                className="sr-only"
              />{" "}
              {m}
            </label>
          ))}
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-medium">
            {method === "pickup" ? "Pickup location" : "Region"}
            <select
              {...register("region")}
              className="field mt-1"
              defaultValue=""
            >
              <option value="" disabled>
                Select…
              </option>
              {regions.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            {errors.region && (
              <span className="mt-1 block text-red-600">
                {errors.region.message}
              </span>
            )}
          </label>
          <F name="town" label="Town / city" />
        </div>
        {method === "delivery" && (
          <>
            <F name="address" label="Address" autoComplete="street-address" />
            <F name="landmark" label="Landmark (optional)" />
          </>
        )}
        <label className="block text-xs font-medium">
          Order notes (optional)
          <textarea {...register("notes")} rows={3} className="field mt-1" />
        </label>
        <Turnstile onToken={setToken} />
        {err && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {err}
          </p>
        )}
        <button
          className="btn-primary w-full"
          disabled={isSubmitting || quote?.error}
        >
          {isSubmitting
            ? "Please wait…"
            : `Pay ${quote?.total != null ? formatPrice(quote.total) : ""}`}
        </button>
        <p className="text-center text-xs text-navy-800/50">
          Secure payment by Paystack. Card or Mobile Money (MTN, Telecel,
          AirtelTigo). We never see your card details.
        </p>
      </form>

      <aside className="h-fit rounded-card border border-navy-800/10 bg-white/90 p-6 lg:sticky lg:top-24">
        <h2 className="eyebrow text-brand-blue">Summary</h2>
        <ul className="mt-4 space-y-3 text-sm">
          {items.map((i) => (
            <li
              key={`${i.productId}:${i.variantId}`}
              className="flex justify-between gap-3"
            >
              <span>
                {i.name}{" "}
                <span className="text-navy-800/50">
                  {[i.size, i.color].filter(Boolean).join(" · ")} × {i.qty}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex gap-2">
          <input
            className="field uppercase"
            placeholder="Promo code"
            value={promoInput}
            onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
            aria-label="Promo code"
          />
          <button
            type="button"
            className="btn-outline !px-4 text-navy-800"
            onClick={() => setPromo(promoInput.trim())}
          >
            Apply
          </button>
        </div>
        {quote?.error && (
          <p className="mt-3 text-xs text-red-600">{quote.error}</p>
        )}
        {quote && !quote.error && (
          <dl className="mt-5 space-y-2 border-t border-navy-800/10 pt-4 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatPrice(quote.subtotal)}</dd>
            </div>
            {quote.discount > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>Discount</dt>
                <dd>-{formatPrice(quote.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd>
                {region ? formatPrice(quote.delivery_fee) : "Select region"}
              </dd>
            </div>
            <div className="flex justify-between border-t border-navy-800/10 pt-3 font-semibold">
              <dt>Total</dt>
              <dd>{formatPrice(quote.total)}</dd>
            </div>
          </dl>
        )}
      </aside>
    </section>
  );
}
