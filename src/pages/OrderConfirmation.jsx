import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient.js";
import { formatPrice } from "../lib/format.js";
import PageHead from "../components/ui/PageHead.jsx";

// Success is shown only after verify-payment confirms the status with Paystack.
export default function OrderConfirmation() {
  const [sp] = useSearchParams();
  const reference = sp.get("reference") || sp.get("trxref");
  const [state, setState] = useState({ phase: "checking" });

  useEffect(() => {
    if (!reference || !supabase) {
      setState({ phase: "missing" });
      return;
    }
    let tries = 0;
    const check = async () => {
      const { data, error } = await supabase.functions.invoke(
        "verify-payment",
        { body: { reference } },
      );
      if (!error && data?.status === "success")
        return setState({ phase: "paid", ...data });
      if (!error && data?.status === "failed")
        return setState({ phase: "failed" });
      if (++tries < 5) setTimeout(check, 2500);
      else setState({ phase: "pending" });
    };
    check();
  }, [reference]);

  const { phase } = state;
  return (
    <section className="mx-auto max-w-xl px-5 py-24 text-center">
      <PageHead title="Order confirmation" />
      {phase === "checking" && (
        <>
          <p className="eyebrow text-brand-blue">One moment</p>
          <h1 className="section-title mt-3">
            Confirming <span className="text-brand-blue">payment</span>
          </h1>
        </>
      )}
      {phase === "paid" && (
        <>
          <p className="eyebrow text-brand-blue">Thank you</p>
          <h1 className="section-title mt-3">
            Order <span className="text-brand-blue">confirmed</span>
          </h1>
          <p className="mt-6">
            Your order number is <strong>{state.order_number}</strong>.
          </p>
          <p className="mt-2 text-sm text-navy-800/70">
            Total paid: {formatPrice(state.total)}. A receipt is on its way to
            your email.
          </p>
          <div className="mt-10 flex justify-center gap-3">
            <Link to="/track" className="btn-outline text-navy-800">
              Track order
            </Link>
            <Link to="/shop" className="btn-primary">
              Keep shopping
            </Link>
          </div>
        </>
      )}
      {phase === "failed" && (
        <>
          <h1 className="section-title">
            Payment <span className="text-brand-blue">failed</span>
          </h1>
          <p className="mt-4 text-sm">No money was taken. You can try again.</p>
          <Link to="/checkout" className="btn-primary mt-8">
            Back to checkout
          </Link>
        </>
      )}
      {phase === "pending" && (
        <>
          <h1 className="section-title">
            Still <span className="text-brand-blue">processing</span>
          </h1>
          <p className="mt-4 text-sm">
            We have not received confirmation yet. If you were charged, your
            order will appear shortly and we will email you.
          </p>
          <Link to="/track" className="btn-primary mt-8">
            Track order
          </Link>
        </>
      )}
      {phase === "missing" && (
        <>
          <h1 className="section-title">
            Nothing <span className="text-brand-blue">here</span>
          </h1>
          <Link to="/shop" className="btn-primary mt-8">
            Shop
          </Link>
        </>
      )}
    </section>
  );
}
