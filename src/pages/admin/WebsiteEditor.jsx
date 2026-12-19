import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useAdminList } from "../../hooks/useAdmin.js";
import {
  adminCreate,
  adminDelete,
  adminUpdate,
  adminUpsert,
} from "../../lib/adminApi.js";
import { useSettingRow } from "../../hooks/useSettingRow.js";
import { useThemeStore, DEFAULT_THEME } from "../../store/themeStore.js";
import { FONT_CHOICES } from "../../components/layout/ThemeLoader.jsx";
import { SECTION_TYPES } from "../../components/sections/Sections.jsx";
import ImageUpload from "../../components/admin/ImageUpload.jsx";
import RichTextEditor from "../../components/admin/RichTextEditor.jsx";
import { toast, confirmDialog } from "../../store/uiStore.js";
import { slugify } from "../../components/admin/CrudPage.jsx";

const L = ({ label, children }) => (
  <label className="block text-xs font-medium">
    {label}
    {children}
  </label>
);
const Save = ({ onClick, children = "Save" }) => (
  <button className="btn-primary !py-2" onClick={onClick}>
    {children}
  </button>
);

/* ---------- Section content schemas (every heading, paragraph, button, link and image is editable) ---------- */
const BTN = (key, label) => ({ key, label, type: "button" });
const COMMON = [
  {
    key: "tone",
    label: "Background",
    type: "select",
    options: ["", "light", "dark"],
  },
  { key: "eyebrow", label: "Eyebrow label" },
  { key: "title", label: "Heading" },
];
const SCHEMA = {
  hero: [
    { key: "eyebrow", label: "Eyebrow label" },
    { key: "title", label: "Wordmark / heading" },
    { key: "tagline", label: "Tagline" },
    BTN("primary", "Primary button"),
    BTN("secondary", "Secondary button"),
  ],
  featured_collection: [
    ...COMMON,
    { key: "collection", label: "Collection slug" },
  ],
  product_row: [
    ...COMMON,
    {
      key: "filter",
      label: "Which products",
      type: "select",
      options: ["", "new", "featured"],
    },
  ],
  editorial_banner: [
    ...COMMON,
    { key: "body", label: "Text", type: "textarea" },
    { key: "image", label: "Image", type: "image" },
    { key: "imageAlt", label: "Image alt text" },
    { key: "imageRight", label: "Image on the right", type: "checkbox" },
    BTN("button", "Button"),
  ],
  text_block: [
    ...COMMON,
    { key: "body", label: "Text", type: "textarea" },
    BTN("button", "Button"),
  ],
  rich_text: [...COMMON, { key: "html", label: "Content", type: "rich" }],
  image_gallery: [
    ...COMMON,
    { key: "images", label: "Images", type: "images" },
  ],
  lookbook: [...COMMON, { key: "images", label: "Images", type: "images" }],
  testimonial: [
    {
      key: "tone",
      label: "Background",
      type: "select",
      options: ["", "light", "dark"],
    },
    { key: "eyebrow", label: "Eyebrow label" },
    { key: "quote", label: "Quote", type: "textarea" },
    { key: "author", label: "Author" },
  ],
  newsletter: [...COMMON, { key: "body", label: "Text", type: "textarea" }],
};

function ContentFields({ type, content, onChange }) {
  const set = (k, v) => onChange({ ...content, [k]: v });
  return (
    <div className="space-y-3">
      {(SCHEMA[type] ?? []).map((f) => {
        const v = content[f.key];
        if (f.type === "button")
          return (
            <fieldset
              key={f.key}
              className="grid grid-cols-2 gap-2 rounded-xl border border-navy-800/10 p-3"
            >
              <legend className="px-1 text-xs font-medium">{f.label}</legend>
              <input
                className="field"
                placeholder="Label"
                value={v?.label ?? ""}
                onChange={(e) => set(f.key, { ...v, label: e.target.value })}
              />
              <input
                className="field"
                placeholder="Link (/shop or https://…)"
                value={v?.href ?? ""}
                onChange={(e) => set(f.key, { ...v, href: e.target.value })}
              />
            </fieldset>
          );
        if (f.type === "images")
          return (
            <div key={f.key} className="space-y-2">
              <p className="text-xs font-medium">{f.label}</p>
              {(v ?? []).map((im, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-xl bg-offwhite p-2"
                >
                  <ImageUpload
                    value={im.url}
                    onChange={(u) =>
                      set(
                        f.key,
                        v.map((x, n) => (n === i ? { ...x, url: u } : x)),
                      )
                    }
                  />
                  <input
                    className="field"
                    placeholder="Alt text"
                    value={im.alt ?? ""}
                    onChange={(e) =>
                      set(
                        f.key,
                        v.map((x, n) =>
                          n === i ? { ...x, alt: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    aria-label="Remove"
                    className="text-red-600"
                    onClick={() =>
                      set(
                        f.key,
                        v.filter((_, n) => n !== i),
                      )
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="text-xs font-semibold text-brand-blue"
                onClick={() => set(f.key, [...(v ?? []), { url: "", alt: "" }])}
              >
                + Add image
              </button>
            </div>
          );
        return (
          <L key={f.key} label={f.label}>
            {f.type === "textarea" && (
              <textarea
                className="field mt-1"
                rows={3}
                value={v ?? ""}
                onChange={(e) => set(f.key, e.target.value)}
              />
            )}
            {f.type === "rich" && (
              <div className="mt-1">
                <RichTextEditor value={v} onChange={(x) => set(f.key, x)} />
              </div>
            )}
            {f.type === "image" && (
              <div className="mt-1">
                <ImageUpload value={v} onChange={(x) => set(f.key, x)} />
              </div>
            )}
            {f.type === "checkbox" && (
              <input
                type="checkbox"
                className="ml-3"
                checked={!!v}
                onChange={(e) => set(f.key, e.target.checked)}
              />
            )}
            {f.type === "select" && (
              <select
                className="field mt-1"
                value={v ?? ""}
                onChange={(e) => set(f.key, e.target.value)}
              >
                {f.options.map((o) => (
                  <option key={o} value={o}>
                    {o || "Automatic (alternates)"}
                  </option>
                ))}
              </select>
            )}
            {!f.type && (
              <input
                className="field mt-1"
                value={v ?? ""}
                onChange={(e) => set(f.key, e.target.value)}
              />
            )}
          </L>
        );
      })}
    </div>
  );
}

/* ---------- Pages & sections ---------- */
function PagesTab() {
  const { data: pages = [] } = useAdminList("pages", {
    order: "created_at",
    asc: true,
  });
  const { data: sections = [] } = useAdminList("page_sections", {
    order: "sort_order",
    asc: true,
  });
  const [slug, setSlug] = useState("home");
  const [open, setOpen] = useState(null);
  const [draft, setDraft] = useState({});
  const [newType, setNewType] = useState("text_block");
  const [newPage, setNewPage] = useState("");
  const page = pages.find((p) => p.slug === slug) ?? pages[0];
  const list = sections.filter((s) => s.page_id === page?.id);

  useEffect(() => {
    setOpen(null);
  }, [slug]);

  async function move(i, d) {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const a = list[i];
    const b = list[j];
    await Promise.all([
      adminUpdate(
        "page_sections",
        a.id,
        { sort_order: b.sort_order === a.sort_order ? j : b.sort_order },
        { silent: true },
      ),
      adminUpdate(
        "page_sections",
        b.id,
        { sort_order: a.sort_order === b.sort_order ? i : a.sort_order },
        { silent: true },
      ),
    ]);
  }
  async function add() {
    await adminCreate("page_sections", {
      page_id: page.id,
      section_type: newType,
      sort_order: list.length + 1,
      visible: true,
      content: {},
    });
  }
  async function addPage(e) {
    e.preventDefault();
    const s = slugify(newPage);
    if (!s) return;
    await adminCreate("pages", { slug: s, title: newPage, published: true });
    setSlug(s);
    setNewPage("");
  }
  if (!page) return <p>Loading…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <L label="Page">
          <select
            className="field mt-1"
            value={page.slug}
            onChange={(e) => setSlug(e.target.value)}
          >
            {pages.map((p) => (
              <option key={p.id} value={p.slug}>
                {p.title} (/{p.slug === "home" ? "" : p.slug})
              </option>
            ))}
          </select>
        </L>
        <form onSubmit={addPage} className="flex gap-2">
          <input
            className="field"
            placeholder="New page title"
            value={newPage}
            onChange={(e) => setNewPage(e.target.value)}
          />
          <button className="btn-outline !py-2 text-navy-800">Add page</button>
        </form>
        {page.slug !== "home" && (
          <button
            className="text-xs text-red-600"
            onClick={async () => {
              if (
                await confirmDialog(
                  `Delete the page "${page.title}" and its sections?`,
                )
              ) {
                await adminDelete("pages", page.id, { noUndo: true });
                setSlug("home");
              }
            }}
          >
            Delete page
          </button>
        )}
      </div>

      <div className="grid gap-3 rounded-card bg-white p-5 sm:grid-cols-2">
        <L label="SEO title">
          <input
            className="field mt-1"
            defaultValue={page.seo_title ?? ""}
            key={page.id + "t"}
            onBlur={(e) =>
              adminUpdate(
                "pages",
                page.id,
                { seo_title: e.target.value || null },
                { silent: true },
              )
            }
          />
        </L>
        <L label="Share image">
          <div className="mt-1">
            <ImageUpload
              key={page.id + "i"}
              value={page.seo_image}
              onChange={(u) =>
                adminUpdate("pages", page.id, { seo_image: u || null })
              }
            />
          </div>
        </L>
        <L label="SEO description">
          <textarea
            className="field mt-1 sm:col-span-2"
            rows={2}
            defaultValue={page.seo_description ?? ""}
            key={page.id + "d"}
            onBlur={(e) =>
              adminUpdate(
                "pages",
                page.id,
                { seo_description: e.target.value || null },
                { silent: true },
              )
            }
          />
        </L>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={page.published}
            onChange={(e) =>
              adminUpdate("pages", page.id, { published: e.target.checked })
            }
          />{" "}
          Page is published
        </label>
      </div>

      <ul className="space-y-3">
        {list.map((s, i) => (
          <li
            key={s.id}
            className={`rounded-card bg-white p-4 ${s.visible ? "" : "opacity-60"}`}
          >
            <div className="flex items-center gap-2">
              <button
                className="flex-1 text-left text-sm font-semibold capitalize"
                onClick={() => {
                  setOpen(open === s.id ? null : s.id);
                  setDraft(s.content ?? {});
                }}
              >
                {i + 1}. {s.section_type.replace("_", " ")}{" "}
                <span className="font-normal text-navy-800/50">
                  {s.content?.title}
                </span>
              </button>
              <button aria-label="Move up" onClick={() => move(i, -1)}>
                <ArrowUp size={15} />
              </button>
              <button aria-label="Move down" onClick={() => move(i, 1)}>
                <ArrowDown size={15} />
              </button>
              <button
                aria-label={s.visible ? "Hide" : "Show"}
                onClick={() =>
                  adminUpdate("page_sections", s.id, { visible: !s.visible })
                }
              >
                {s.visible ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
              <button
                aria-label="Delete section"
                className="text-red-600"
                onClick={async () =>
                  (await confirmDialog("Delete this section?")) &&
                  adminDelete("page_sections", s.id)
                }
              >
                <Trash2 size={15} />
              </button>
            </div>
            {open === s.id && (
              <div className="mt-4 space-y-4 border-t border-navy-800/10 pt-4">
                <ContentFields
                  type={s.section_type}
                  content={draft}
                  onChange={setDraft}
                />
                <Save
                  onClick={async () => {
                    await adminUpdate("page_sections", s.id, {
                      content: draft,
                    });
                  }}
                >
                  Save section
                </Save>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="flex gap-3">
        <select
          className="field max-w-[220px]"
          value={newType}
          onChange={(e) => setNewType(e.target.value)}
        >
          {SECTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace("_", " ")}
            </option>
          ))}
        </select>
        <button className="btn-primary !py-2" onClick={add}>
          <Plus size={14} /> Add section
        </button>
      </div>
    </div>
  );
}

/* ---------- Navigation ---------- */
function NavTab() {
  const { data = [] } = useAdminList("nav_items", {
    order: "sort_order",
    asc: true,
  });
  const [form, setForm] = useState({ area: "header", label: "", href: "" });
  return (
    <div className="space-y-6">
      {["header", "footer"].map((area) => (
        <section key={area} className="rounded-card bg-white p-5">
          <h3 className="eyebrow capitalize text-brand-blue">{area} links</h3>
          <ul className="mt-3 space-y-2">
            {data
              .filter((n) => n.area === area)
              .map((n) => (
                <li
                  key={n.id}
                  className="grid grid-cols-[1fr_1fr_70px_auto_auto] items-center gap-2"
                >
                  <input
                    className="field !py-1.5"
                    defaultValue={n.label}
                    onBlur={(e) =>
                      e.target.value !== n.label &&
                      adminUpdate(
                        "nav_items",
                        n.id,
                        { label: e.target.value },
                        { silent: true },
                      )
                    }
                  />
                  <input
                    className="field !py-1.5"
                    defaultValue={n.href}
                    onBlur={(e) =>
                      e.target.value !== n.href &&
                      adminUpdate(
                        "nav_items",
                        n.id,
                        { href: e.target.value },
                        { silent: true },
                      )
                    }
                  />
                  <input
                    className="field !py-1.5"
                    type="number"
                    defaultValue={n.sort_order}
                    aria-label="Order"
                    onBlur={(e) =>
                      Number(e.target.value) !== n.sort_order &&
                      adminUpdate(
                        "nav_items",
                        n.id,
                        { sort_order: Number(e.target.value) },
                        { silent: true },
                      )
                    }
                  />
                  <button
                    aria-label="Toggle visible"
                    onClick={() =>
                      adminUpdate("nav_items", n.id, { visible: !n.visible })
                    }
                  >
                    {n.visible ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                  <button
                    aria-label="Delete"
                    className="text-red-600"
                    onClick={async () =>
                      (await confirmDialog("Delete this link?")) &&
                      adminDelete("nav_items", n.id)
                    }
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
      <form
        className="grid gap-2 rounded-card bg-white p-5 sm:grid-cols-4"
        onSubmit={async (e) => {
          e.preventDefault();
          await adminCreate("nav_items", { ...form, sort_order: 99 });
          setForm({ ...form, label: "", href: "" });
        }}
      >
        <select
          className="field"
          value={form.area}
          onChange={(e) => setForm({ ...form, area: e.target.value })}
        >
          <option>header</option>
          <option>footer</option>
        </select>
        <input
          className="field"
          required
          placeholder="Label"
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
        />
        <input
          className="field"
          required
          placeholder="/page or https://…"
          value={form.href}
          onChange={(e) => setForm({ ...form, href: e.target.value })}
        />
        <button className="btn-primary !py-2">Add link</button>
      </form>
    </div>
  );
}

/* ---------- Site: announcement, brand, contact, social, analytics ---------- */
function SiteTab() {
  const brand = useSettingRow("brand", {
    name: "3TN",
    tagline: "",
    logo: "",
    favicon: "",
    currency: "GHS",
  });
  const ann = useSettingRow("announcement", { enabled: true, text: "" });
  const contact = useSettingRow("contact", {
    whatsapp: "",
    email: "",
    address: "",
  });
  const social = useSettingRow("social", { instagram: "", tiktok: "", x: "" });
  const an = useSettingRow("analytics", { ga_id: "", meta_pixel_id: "" });
  const Box = ({ title, row, children }) => (
    <section className="space-y-3 rounded-card bg-white p-5">
      <h3 className="eyebrow text-brand-blue">{title}</h3>
      {children}
      <Save onClick={row.save} />
    </section>
  );
  const T = ({ row, k, label, ...p }) => (
    <L label={label}>
      <input
        className="field mt-1"
        value={row.value[k] ?? ""}
        onChange={(e) => row.set(k, e.target.value)}
        {...p}
      />
    </L>
  );
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Box title="Announcement bar" row={ann}>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={!!ann.value.enabled}
            onChange={(e) => ann.set("enabled", e.target.checked)}
          />{" "}
          Show the bar
        </label>
        <T row={ann} k="text" label="Text" />
      </Box>
      <Box title="Logo and favicon" row={brand}>
        <T row={brand} k="name" label="Brand name" />
        <T row={brand} k="tagline" label="Tagline" />
        <L label="Logo (replaces the text wordmark in the navbar)">
          <div className="mt-1">
            <ImageUpload
              value={brand.value.logo}
              onChange={(u) => brand.set("logo", u)}
            />
          </div>
        </L>
        <L label="Favicon">
          <div className="mt-1">
            <ImageUpload
              value={brand.value.favicon}
              onChange={(u) => brand.set("favicon", u)}
            />
          </div>
        </L>
      </Box>
      <Box title="Contact details" row={contact}>
        <T
          row={contact}
          k="whatsapp"
          label="WhatsApp number (international, e.g. 233241234567)"
        />
        <T row={contact} k="email" label="Public contact email" type="email" />
        <T row={contact} k="address" label="Address (also used for the map)" />
      </Box>
      <Box title="Social links" row={social}>
        <T row={social} k="instagram" label="Instagram URL" />
        <T row={social} k="tiktok" label="TikTok URL" />
        <T row={social} k="x" label="X / Twitter URL" />
      </Box>
      <Box title="Analytics (loads only after cookie consent)" row={an}>
        <T row={an} k="ga_id" label="Google Analytics ID (G-XXXXXXXXXX)" />
        <T row={an} k="meta_pixel_id" label="Meta Pixel ID" />
      </Box>
    </div>
  );
}

/* ---------- Theme ---------- */
const COLOR_TOKENS = [
  ["--brand-blue", "Primary (blue)"],
  ["--brand-gold", "Accent (gold)"],
  ["--navy-800", "Navy 800 (dark sections)"],
  ["--navy-700", "Navy 700 (panels)"],
  ["--navy-900", "Navy 900 (footer)"],
  ["--white", "White"],
  ["--offwhite", "Off-white"],
  ["--muted", "Muted"],
];
const BTN_STYLES = { Pill: "9999px", Rounded: "14px", Square: "2px" };

// Type or paste a hex code; it applies as soon as it is a valid #RRGGBB (the "#" is optional).
function HexInput({ value, onCommit }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    setDraft(value);
  }, [value]);
  const change = (raw) => {
    const v = raw.trim();
    setDraft(v);
    const full = v.startsWith("#") ? v : `#${v}`;
    if (/^#[0-9a-fA-F]{6}$/.test(full)) onCommit(full.toLowerCase());
  };
  return (
    <input
      type="text"
      className="field !w-24 !py-1 font-mono"
      value={draft}
      maxLength={7}
      spellCheck={false}
      onChange={(e) => change(e.target.value)}
      onBlur={() => setDraft(value)}
    />
  );
}

function ThemeTab() {
  const { data: rows = [] } = useAdminList("theme_settings", {
    order: "token",
    asc: true,
  });
  const apply = useThemeStore((s) => s.applyTokens);
  const reset = useThemeStore((s) => s.reset);
  const [t, setT] = useState({
    ...DEFAULT_THEME,
    "--font-display": "Poppins",
    "--font-body": "Poppins",
    "--btn-radius": "9999px",
  });
  const [saved, setSaved] = useState(null);
  useEffect(() => {
    if (rows.length) {
      const m = Object.fromEntries(rows.map((r) => [r.token, r.value]));
      setT((x) => ({ ...x, ...m }));
      setSaved(m);
    }
  }, [rows.length]); // eslint-disable-line

  // Live preview: tokens are applied to :root immediately, saved only on Publish.
  const set = (k, v) => {
    setT((x) => ({ ...x, [k]: v }));
    apply({ [k]: k.startsWith("--font") ? `"${v}"` : v });
  };
  const radius = parseInt(t["--radius-card"], 10) || 24;

  async function publish() {
    for (const [token, value] of Object.entries(t))
      await adminUpsert(
        "theme_settings",
        { token, value: String(value) },
        "token",
      );
    toast("Theme published. The live site updates immediately.");
  }
  async function resetDefault() {
    if (
      !(await confirmDialog(
        "Reset every color, font and radius to the defaults?",
        { confirmLabel: "Reset" },
      ))
    )
      return;
    const d = {
      ...DEFAULT_THEME,
      "--font-display": "Poppins",
      "--font-body": "Poppins",
      "--btn-radius": "9999px",
    };
    setT(d);
    reset();
    for (const [token, value] of Object.entries(d))
      await adminUpsert("theme_settings", { token, value }, "token");
    toast("Theme reset to default");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5 rounded-card bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {COLOR_TOKENS.map(([k, label]) => (
            <label
              key={k}
              className="flex items-center justify-between gap-3 text-xs font-medium"
            >
              {label}
              <span className="flex items-center gap-2">
                <HexInput value={t[k]} onCommit={(v) => set(k, v)} />
                <input
                  type="color"
                  value={t[k]}
                  onChange={(e) => set(k, e.target.value)}
                  aria-label={label}
                  className="h-9 w-12 cursor-pointer rounded"
                />
              </span>
            </label>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <L label="Heading font">
            <select
              className="field mt-1"
              value={t["--font-display"]}
              onChange={(e) => set("--font-display", e.target.value)}
            >
              {FONT_CHOICES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </L>
          <L label="Body font">
            <select
              className="field mt-1"
              value={t["--font-body"]}
              onChange={(e) => set("--font-body", e.target.value)}
            >
              {FONT_CHOICES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </L>
          <L label={`Card corner radius: ${radius}px`}>
            <input
              type="range"
              min="0"
              max="48"
              className="mt-2 w-full"
              value={radius}
              onChange={(e) => set("--radius-card", `${e.target.value}px`)}
            />
          </L>
          <L label="Button style">
            <select
              className="field mt-1"
              value={t["--btn-radius"]}
              onChange={(e) => set("--btn-radius", e.target.value)}
            >
              {Object.entries(BTN_STYLES).map(([n, v]) => (
                <option key={n} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </L>
        </div>
        <div className="flex gap-3">
          <Save onClick={publish}>Publish theme</Save>
          <button
            className="btn-outline !py-2 text-navy-800"
            onClick={resetDefault}
          >
            Reset to default
          </button>
        </div>
        {saved && (
          <p className="text-[11px] text-navy-800/50">
            Unsaved changes preview on this page only until you publish.
          </p>
        )}
      </div>
      <aside className="space-y-4 rounded-card bg-navy-800 p-6 text-white">
        <p className="eyebrow text-brand-gold">Preview</p>
        <h3 className="font-display text-2xl font-extrabold uppercase">
          Our <span className="text-brand-gold">Collections</span>
        </h3>
        <div className="flex gap-2">
          <span className="btn-primary !py-2">Shop</span>
          <span className="btn-gold !py-2">Explore</span>
        </div>
        <div className="rounded-card bg-navy-700 p-4 text-sm text-muted">
          A card on a dark section.
        </div>
        <div className="rounded-card bg-white p-4 text-sm text-navy-800">
          A card on a light section.
        </div>
      </aside>
    </div>
  );
}

const TABS = {
  pages: ["Pages and sections", PagesTab],
  nav: ["Navigation", NavTab],
  site: ["Site details", SiteTab],
  theme: ["Theme", ThemeTab],
};

export default function WebsiteEditor() {
  const [tab, setTab] = useState("pages");
  const Active = TABS[tab][1];
  return (
    <div>
      <h1 className="text-2xl font-extrabold uppercase">Website editor</h1>
      <p className="mt-2 text-sm text-navy-800/60">
        Every change appears on the live site immediately. Use the toast to
        undo.
      </p>
      <div className="mt-5 flex flex-wrap gap-2 border-b border-navy-800/10 pb-3">
        {Object.entries(TABS).map(([k, [label]]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`rounded-pill px-4 py-1.5 text-xs font-semibold uppercase tracking-widest ${tab === k ? "bg-brand-blue text-white" : "bg-white"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-6">
        <Active />
      </div>
    </div>
  );
}
