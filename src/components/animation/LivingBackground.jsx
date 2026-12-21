import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { useLocation } from "react-router-dom";
import { useAnimation, useProducts } from "../../hooks/useData.js";

// ---------------------------------------------------------------------------
// Living Background.
// One GSAP timeline tweens three scene weights {scatter, strip, ring}. A ticker
// then positions every card as a weighted blend of the three layouts, so
// transitions are always smooth. Transforms and opacity only; never blocks input.
// ---------------------------------------------------------------------------

export const DEFAULT_ANIMATION = {
  loop: true,
  scenes: ["scatter", "strip", "ring"],
  secondsPerScene: 8,
  transitionSeconds: 2.4,
  speed: 1,
  cardWidth: 160,
  cardRadius: 24,
  rotation: 12,
  maxCardsDesktop: 24,
  maxCardsMobile: 10,
  home: {
    opacityScale: 1,
    speedScale: 1,
    overlayColor: "--white",
    overlayOpacity: 0.55,
    blur: 0,
  },
  inner: {
    opacityScale: 0.7,
    speedScale: 0.5,
    overlayColor: "--white",
    overlayOpacity: 0.85,
    blur: 4,
  },
};

const SCENE_WEIGHTS = {
  scatter: { s: 1, t: 0, r: 0 },
  strip: { s: 0, t: 1, r: 0 },
  ring: { s: 0, t: 0, r: 1 },
};

// Deterministic pseudo-random so layouts stay stable between renders.
const rand = (seed) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

export function mergeConfig(s = {}) {
  const raw = { ...DEFAULT_ANIMATION, ...(s || {}) };
  // Coerce every numeric field to a finite, bounded number so bad data can never freeze the page.
  Object.keys(DEFAULT_ANIMATION).forEach((k) => {
    if (typeof DEFAULT_ANIMATION[k] === "number") {
      const n = Number(raw[k]);
      raw[k] = Number.isFinite(n)
        ? Math.min(Math.max(n, -10000), 10000)
        : DEFAULT_ANIMATION[k];
    }
  });
  return {
    ...raw,
    home: { ...DEFAULT_ANIMATION.home, ...((s && s.home) || {}) },
    inner: { ...DEFAULT_ANIMATION.inner, ...((s && s.inner) || {}) },
  };
}

// `config`/`images` props let the admin preview render unsaved drafts.
// `contained` renders inside a relative box instead of fixed to the viewport.
export default function LivingBackground({
  config: configProp,
  images: imagesProp,
  contained = false,
  isHome: isHomeProp,
}) {
  const { pathname } = useLocation();
  const { data } = useAnimation();
  const { data: products = [] } = useProducts();
  const host = useRef(null);
  const isHome = isHomeProp ?? pathname === "/";

  const cfg = useMemo(
    () => mergeConfig(configProp ?? data?.settings),
    [configProp, data],
  );
  const mode = isHome ? cfg.home : cfg.inner;

  // Use admin images; fall back to product images when fewer than 6 are uploaded.
  const urls = useMemo(() => {
    const own = (imagesProp ?? data?.images ?? [])
      .filter((i) => i.enabled !== false)
      .map((i) => i.image_url);
    if (own.length >= 6) return own;
    const prod = products.flatMap((p) =>
      (p.product_images ?? []).slice(0, 1).map((i) => i.image_url),
    );
    return [...own, ...prod];
  }, [imagesProp, data, products]);

  useEffect(() => {
    const el = host.current;
    if (!el || urls.length === 0) return undefined;

    const mobile = window.innerWidth < 768;
    const count = Math.min(
      mobile ? cfg.maxCardsMobile : cfg.maxCardsDesktop,
      Math.max(urls.length, mobile ? 6 : 10),
    );
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const box = () => ({
      w: el.clientWidth || window.innerWidth,
      h: el.clientHeight || window.innerHeight,
    });

    // Build cards
    el.innerHTML = "";
    const baseW = mobile ? cfg.cardWidth * 0.7 : cfg.cardWidth;
    const cards = Array.from({ length: count }, (_, i) => {
      const depth = 0.7 + rand(i + 1) * 0.6; // size variation
      const node = document.createElement("div");
      const w = baseW * depth;
      node.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${(w * 4) / 3}px;margin:${(-w * 2) / 3}px 0 0 ${-w / 2}px;border-radius:${cfg.cardRadius}px;overflow:hidden;box-shadow:0 18px 40px rgba(5,13,45,.18);will-change:transform,opacity;backface-visibility:hidden;${depth < 0.85 && !mobile ? "filter:blur(1.5px);" : ""}`;
      const img = document.createElement("img");
      img.dataset.src = urls[i % urls.length]; // loaded in batches below so the page content wins the bandwidth
      img.alt = "";
      img.decoding = "async";
      img.fetchPriority = "low";
      img.draggable = false;
      img.style.cssText =
        "width:100%;height:100%;object-fit:cover;display:block";
      node.appendChild(img);
      el.appendChild(node);
      return {
        node,
        depth,
        i,
        ox: rand(i + 11),
        oy: rand(i + 21),
        rot: (rand(i + 31) - 0.5) * 2 * cfg.rotation,
        ph: rand(i + 41) * 6.28,
      };
    });

    // Load background photos in small batches after the page itself has loaded.
    const loadBatch = (from, to) =>
      cards.slice(from, to).forEach((c) => {
        const im = c.node.firstChild;
        if (im?.dataset.src) im.src = im.dataset.src;
      });
    const timers = [
      setTimeout(() => loadBatch(0, 5), 200),
      setTimeout(() => loadBatch(5, 10), 2500),
      setTimeout(() => loadBatch(10, count), 5000),
    ];

    const w = { s: 1, t: 0, r: 0 };
    const state = { time: 0, paused: false };
    const speed = () => cfg.speed * mode.speedScale;

    const place = () => {
      const { w: W, h: H } = box();
      const gap = baseW * 1.25;
      const total = gap * count;
      const R = Math.min(W, H) * (mobile ? 0.36 : 0.34);
      const t = state.time;
      cards.forEach((c) => {
        // scatter: fixed random spot with a gentle drift
        const sx = (c.ox - 0.5) * W * 0.95 + Math.sin(t * 0.35 + c.ph) * 18;
        const sy = (c.oy - 0.5) * H * 0.95 + Math.cos(t * 0.3 + c.ph) * 18;
        // strip: horizontal marquee, wrapping
        let tx = ((c.i * gap + t * 40) % total) - total / 2;
        const ty = Math.sin(c.i * 0.9) * 14;
        // ring: circle around centre, slowly rotating
        const a = (c.i / count) * Math.PI * 2 + t * 0.12;
        const rx = Math.cos(a) * R * 1.25;
        const ry = Math.sin(a) * R;
        const x = W / 2 + w.s * sx + w.t * tx + w.r * rx;
        const y = H / 2 + w.s * sy + w.t * ty + w.r * ry;
        const rot =
          w.s * c.rot +
          w.t * (c.rot * 0.3) +
          w.r * ((a * 180) / Math.PI + 90) * 0.15;
        const scale = (0.9 + 0.1 * c.depth) * (1 + w.r * 0.05);
        c.node.style.transform = `translate3d(${x}px,${y}px,0) rotate(${rot}deg) scale(${scale})`;
        c.node.style.opacity = String(
          Math.min(1, mode.opacityScale * (0.55 + 0.45 * c.depth)),
        );
      });
    };

    let tl;
    if (reduce) {
      // Static soft collage, no motion.
      state.time = 0;
      place();
    } else {
      const order = cfg.scenes.length
        ? cfg.scenes
        : ["scatter", "strip", "ring"];
      Object.assign(w, SCENE_WEIGHTS[order[0]]);
      tl = gsap.timeline({ repeat: cfg.loop ? -1 : 0 });
      const seq = cfg.loop ? [...order.slice(1), order[0]] : order.slice(1); // return to first scene, then repeat
      tl.to({}, { duration: cfg.secondsPerScene });
      seq.forEach((name) => {
        tl.to(w, {
          ...SCENE_WEIGHTS[name],
          duration: cfg.transitionSeconds,
          ease: "power2.inOut",
        });
        tl.to({}, { duration: cfg.secondsPerScene });
      });
      let acc = 0;
      const tick = (_t, dt) => {
        if (state.paused) return;
        state.time += (dt / 1000) * speed();
        acc += dt;
        if (mobile && acc < 33) return; // ~30 frames a second on phones keeps taps responsive
        acc = 0;
        place();
      };
      gsap.ticker.add(tick);
      el._cleanup = () => gsap.ticker.remove(tick);
    }

    const onVis = () => {
      state.paused = document.hidden;
      if (tl) document.hidden ? tl.pause() : tl.resume();
    };
    document.addEventListener("visibilitychange", onVis);
    const onResize = () => place();
    window.addEventListener("resize", onResize);

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("resize", onResize);
      timers.forEach(clearTimeout);
      el._cleanup?.();
      tl?.kill();
      el.innerHTML = "";
    };
  }, [urls, cfg, mode.speedScale, mode.opacityScale]); // eslint-disable-line

  const overlayColor = `var(${mode.overlayColor || "--white"})`;
  const pos = contained ? "absolute" : "fixed";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none overflow-hidden"
      style={{ position: pos, inset: 0, zIndex: contained ? 0 : -1 }}
    >
      <div ref={host} style={{ position: "absolute", inset: 0 }} />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: overlayColor,
          opacity: mode.overlayOpacity,
          backdropFilter: mode.blur ? `blur(${mode.blur}px)` : undefined,
          WebkitBackdropFilter: mode.blur ? `blur(${mode.blur}px)` : undefined,
        }}
      />
    </div>
  );
}
