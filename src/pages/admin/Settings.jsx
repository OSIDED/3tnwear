import { useSettingRow } from "../../hooks/useSettingRow.js";
import AudioUpload from "../../components/ui/AudioUpload.jsx";
import { PAYSTACK_PUBLIC_KEY } from "../../lib/config.js";

function Card({ title, children, onSave }) {
  return (
    <section className="space-y-4 rounded-card bg-white p-6">
      <h2 className="eyebrow text-brand-blue">{title}</h2>
      {children}
      <button className="btn-primary !py-2" onClick={onSave}>
        Save
      </button>
    </section>
  );
}
const L = ({ label, children }) => (
  <label className="block text-xs font-medium">
    {label}
    {children}
  </label>
);

export default function Settings() {
  const brand = useSettingRow("brand", {
    name: "3TN",
    tagline: "",
    logo: "",
    favicon: "",
    currency: "GHS",
  });
  const owner = useSettingRow("owner_email", { value: "" }, false); // private row
  const music = useSettingRow("music", {
    enabled: false,
    url: "",
    volume: 0.5,
    title: "",
  });
  const maint = useSettingRow("maintenance", { enabled: false, message: "" });
  const mode = PAYSTACK_PUBLIC_KEY.startsWith("pk_live")
    ? "LIVE"
    : PAYSTACK_PUBLIC_KEY.startsWith("pk_test")
      ? "TEST"
      : "NOT SET";

  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-extrabold uppercase">Settings</h1>

      <Card title="Store" onSave={brand.save}>
        <L label="Store name">
          <input
            className="field mt-1"
            value={brand.value.name}
            onChange={(e) => brand.set("name", e.target.value)}
          />
        </L>
        <L label="Tagline">
          <input
            className="field mt-1"
            value={brand.value.tagline}
            onChange={(e) => brand.set("tagline", e.target.value)}
          />
        </L>
        <L label="Currency">
          <input className="field mt-1" value="GHS (Ghana cedi)" disabled />
        </L>
        <p className="text-[11px] text-navy-800/50">
          Paystack charges are fixed to GHS on the server.
        </p>
      </Card>

      <Card title="Background music" onSave={music.save}>
        <L label="Song (MP3, M4A, AAC, OGG or WAV, up to 15 MB)">
          <div className="mt-1">
            <AudioUpload
              value={music.value.url}
              onChange={(u) => music.set("url", u)}
            />
          </div>
        </L>
        <L label="Song name (shown when hovering the music button)">
          <input
            className="field mt-1"
            value={music.value.title}
            onChange={(e) => music.set("title", e.target.value)}
          />
        </L>
        <L label={`Volume: ${Math.round(music.value.volume * 100)}%`}>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            className="mt-2 w-full"
            value={music.value.volume}
            onChange={(e) => music.set("volume", Number(e.target.value))}
          />
        </L>
        <label className="flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={!!music.value.enabled}
            onChange={(e) => music.set("enabled", e.target.checked)}
          />{" "}
          Play music on the website
        </label>
        <p className="text-[11px] text-navy-800/50">
          The song loops forever. Browsers do not allow sound before a visitor
          interacts, so it starts on their first tap or click if autoplay is
          blocked. Visitors can mute it with the round button. Only use music
          you own or have a licence for.
        </p>
      </Card>

      <Card title="Order notifications" onSave={owner.save}>
        <L label="Owner notification email (new paid orders and contact messages)">
          <input
            type="email"
            className="field mt-1"
            value={owner.value.value}
            onChange={(e) => owner.set("value", e.target.value)}
            placeholder="owner@example.com"
          />
        </L>
        <p className="text-[11px] text-navy-800/50">
          Stored privately: visitors cannot read it. The OWNER_EMAIL function
          secret is used if this is empty.
        </p>
      </Card>

      <section className="rounded-card bg-white p-6">
        <h2 className="eyebrow text-brand-blue">Paystack</h2>
        <p className="mt-3 text-sm">
          Mode:{" "}
          <strong
            className={mode === "LIVE" ? "text-green-700" : "text-brand-blue"}
          >
            {mode}
          </strong>{" "}
          <span className="text-navy-800/50">
            (from the public key in the site's environment)
          </span>
        </p>
        <p className="mt-2 text-xs text-navy-800/60">
          Webhook URL to set in the Paystack dashboard:{" "}
          <code>
            https://&lt;project-ref&gt;.supabase.co/functions/v1/paystack-webhook
          </code>
        </p>
      </section>

      <Card title="Maintenance mode" onSave={maint.save}>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={!!maint.value.enabled}
            onChange={(e) => maint.set("enabled", e.target.checked)}
          />{" "}
          Show the Coming Soon page to visitors (signed-in staff can still
          preview)
        </label>
        <L label="Message">
          <input
            className="field mt-1"
            value={maint.value.message}
            onChange={(e) => maint.set("message", e.target.value)}
          />
        </L>
      </Card>
    </div>
  );
}
