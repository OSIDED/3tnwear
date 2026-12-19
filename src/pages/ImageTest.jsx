import { useEffect, useState } from "react";
import {
  useAnimation,
  usePage,
  useProducts,
  useCollections,
  useSettings,
} from "../hooks/useData.js";

// Temporary diagnostic page (/imgtest): shows, on the phone itself, whether each image URL
// loads and what the server answers. Delete this page and its route once images are fixed.

function probe(url) {
  return new Promise((resolve) => {
    const out = { img: "…", fetch: "…", body: "" };
    const done = () => resolve({ ...out });
    const img = new Image();
    const timer = setTimeout(() => {
      out.img = "TIMEOUT after 15s";
    }, 15000);
    img.onload = () => {
      clearTimeout(timer);
      out.img = `LOADS OK (${img.naturalWidth}x${img.naturalHeight})`;
    };
    img.onerror = () => {
      clearTimeout(timer);
      out.img = "FAILS to load as an image";
    };
    img.src = url;
    fetch(url, { cache: "no-store" })
      .then(async (r) => {
        out.fetch = `HTTP ${r.status} | type: ${r.headers.get("content-type")} | size: ${r.headers.get("content-length") || "?"}`;
        if (!r.ok || !(r.headers.get("content-type") || "").startsWith("image"))
          out.body = (await r.text()).slice(0, 200);
      })
      .catch((e) => {
        out.fetch = `fetch error: ${e.message}`;
      })
      .finally(() => setTimeout(done, 1500));
  });
}

export default function ImageTest() {
  const { data: settings } = useSettings();
  const { data: cols = [] } = useCollections();
  const { data: home } = usePage("home");
  const { data: anim } = useAnimation();
  const { data: products = [] } = useProducts();
  const [results, setResults] = useState({});

  const items = [];
  const add = (label, url) => {
    if (url && !url.startsWith("data:") && !items.some((i) => i.url === url))
      items.push({ label, url });
  };
  add("Logo", settings?.brand?.logo);
  cols
    .slice(0, 3)
    .forEach((c) => add(`Collection cover: ${c.name}`, c.cover_image));
  (home?.sections ?? []).forEach((s) => {
    add(`Home ${s.section_type} image`, s.content?.image);
    (s.content?.images ?? [])
      .slice(0, 2)
      .forEach((im, i) => add(`Home ${s.section_type} #${i + 1}`, im.url));
  });
  (anim?.images ?? [])
    .slice(0, 2)
    .forEach((im, i) => add(`Background photo #${i + 1}`, im.image_url));
  products
    .slice(0, 2)
    .forEach((p) =>
      add(`Product: ${p.name}`, p.product_images?.[0]?.image_url),
    );

  const key = items.map((i) => i.url).join("|");
  useEffect(() => {
    let alive = true;
    items.forEach(async (i) => {
      const r = await probe(i.url);
      if (alive) setResults((x) => ({ ...x, [i.url]: r }));
    });
    return () => {
      alive = false;
    };
  }, [key]); // eslint-disable-line

  return (
    <div className="mx-auto max-w-xl p-5 text-xs">
      <h1 className="text-lg font-extrabold">Image test</h1>
      <div className="mt-3 break-all rounded-xl bg-offwhite p-3">
        <p>Page address: {window.location.origin}</p>
        <p>Secure context: {String(window.isSecureContext)}</p>
        <p>Connection: {navigator.connection?.effectiveType || "unknown"}</p>
        <p>Browser: {navigator.userAgent}</p>
      </div>
      {items.length === 0 && (
        <p className="mt-4">Loading the list of images…</p>
      )}
      <ul className="mt-4 space-y-3">
        {items.map((i) => {
          const r = results[i.url];
          const bad =
            r && (r.img.startsWith("FAILS") || r.img.startsWith("TIMEOUT"));
          return (
            <li
              key={i.url}
              className={`break-all rounded-xl border p-3 ${bad ? "border-red-400 bg-red-50" : "border-navy-800/15"}`}
            >
              <p className="text-sm font-bold">{i.label}</p>
              <p className="mt-1 text-navy-800/60">{i.url}</p>
              {r ? (
                <>
                  <p className="mt-2">
                    <b>Image:</b> {r.img}
                  </p>
                  <p>
                    <b>Fetch:</b> {r.fetch}
                  </p>
                  {r.body && (
                    <p>
                      <b>Server said:</b> {r.body}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2">Testing…</p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
