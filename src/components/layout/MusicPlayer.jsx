import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useSettings } from "../../hooks/useData.js";

// Only http(s) addresses are ever played.
const safeHref = (u) =>
  /^https?:\/\//i.test(String(u || "").trim()) ? String(u).trim() : "";

const KEY = "3tn-music-off";
const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
const write = (off) => {
  try {
    localStorage.setItem(KEY, off ? "1" : "0");
  } catch {
    /* storage unavailable */
  }
};

// Looping background song. Browsers block sound until the visitor interacts with the page,
// so we try to play straight away and, if blocked, start on the first tap/click/key press.
// The visitor's choice to turn it off is remembered on their device.
export default function MusicPlayer() {
  const { data: s } = useSettings();
  const m = s?.music;
  const src = m?.enabled && m?.url ? safeHref(m.url) : "";
  const audio = useRef(null);
  const [off, setOff] = useState(read);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const a = audio.current;
    if (!a || !src) return undefined;
    a.volume = Math.min(Math.max(Number(m?.volume ?? 0.5), 0), 1);
    if (off) {
      a.pause();
      setPlaying(false);
      return undefined;
    }

    let done = false;
    const start = () =>
      a
        .play()
        .then(() => {
          done = true;
          setPlaying(true);
          cleanup();
        })
        .catch(() => {});
    const events = ["pointerdown", "keydown", "touchend"];
    function cleanup() {
      events.forEach((e) => window.removeEventListener(e, start));
    }
    events.forEach((e) => window.addEventListener(e, start, { passive: true }));
    // Wait until the page has finished loading so the song never competes with the page itself.
    let t;
    const first = () => {
      t = setTimeout(start, 1500);
    };
    if (document.readyState === "complete") first();
    else window.addEventListener("load", first, { once: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("load", first);
      if (!done) cleanup();
    };
  }, [src, off, m?.volume]); // eslint-disable-line

  if (!src) return null;

  const toggle = () => {
    const next = !off;
    setOff(next);
    write(next);
    if (!next)
      audio.current
        ?.play()
        .then(() => setPlaying(true))
        .catch(() => {});
  };

  return (
    <>
      <audio
        ref={audio}
        src={src}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={off || !playing ? "Play music" : "Mute music"}
        aria-pressed={!off && playing}
        title={m?.title || "Music"}
        className="fixed bottom-5 left-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-navy-900 text-white shadow-lg ring-1 ring-white/20 transition hover:scale-105"
      >
        {off || !playing ? (
          <VolumeX size={20} />
        ) : (
          <Volume2 size={20} className="text-brand-gold" />
        )}
      </button>
    </>
  );
}
