import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Trash2, UploadCloud } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient.js';
import { adminCreate, adminDelete, adminUpdate } from '../../lib/adminApi.js';
import { useAdminList } from '../../hooks/useAdmin.js';
import { uploadImage, removeImage, validateImage } from '../../lib/image.js';
import { toast, confirmDialog } from '../../store/uiStore.js';
import { useAnimation } from '../../hooks/useData.js';
import LivingBackground, { mergeConfig } from '../../components/animation/LivingBackground.jsx';

const ALL_SCENES = ['scatter', 'strip', 'ring'];
const COLORS = ['--white', '--offwhite', '--navy-800', '--navy-900', '--brand-blue', '--brand-gold'];

function Num({ label, value, onChange, step = 1, min = 0, max }) {
  return (
    <label className="block text-xs font-medium">
      {label}
      <input type="number" className="field mt-1" value={value} step={step} min={min} max={max} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function ModeFields({ title, mode, onChange }) {
  const set = (k, v) => onChange({ ...mode, [k]: v });
  return (
    <fieldset className="rounded-2xl border border-navy-800/10 p-4">
      <legend className="px-2 text-sm font-semibold">{title}</legend>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs font-medium">Overlay color
          <select className="field mt-1" value={mode.overlayColor} onChange={(e) => set('overlayColor', e.target.value)}>
            {COLORS.map((c) => <option key={c} value={c}>{c.replace('--', '')}</option>)}
          </select>
        </label>
        <Num label="Overlay opacity (0-0.9)" value={mode.overlayOpacity} step={0.05} max={0.9} onChange={(v) => set('overlayOpacity', Math.min(0.9, v))} />
        <Num label="Blur (px)" value={mode.blur} max={20} onChange={(v) => set('blur', v)} />
        <Num label="Speed multiplier" value={mode.speedScale} step={0.1} onChange={(v) => set('speedScale', v)} />
        <Num label="Card opacity (0-1)" value={mode.opacityScale} step={0.1} max={1} onChange={(v) => set('opacityScale', v)} />
      </div>
    </fieldset>
  );
}

export default function AnimationManager() {
  const { data: images = [], isLoading } = useAdminList('animation_images', { order: 'sort_order', asc: true });
  const { data: live } = useAnimation();
  const [cfg, setCfg] = useState(null);
  const [dragId, setDragId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [previewHome, setPreviewHome] = useState(false);
  const fileRef = useRef();

  useEffect(() => { if (live && !cfg) setCfg(mergeConfig(live.settings)); }, [live]); // eslint-disable-line

  async function upload(files) {
    setUploading(true);
    let n = images.length;
    for (const f of Array.from(files)) {
      try {
        validateImage(f);
        const { url } = await uploadImage(f, 'animation-images');
        await adminCreate('animation_images', { image_url: url, sort_order: n++, enabled: true }, { silent: true });
      } catch (e) { toast(`${f.name}: ${e.message}`, { kind: 'error' }); }
    }
    setUploading(false);
    toast('Upload complete');
  }

  async function remove(img) {
    if (!(await confirmDialog('Delete this image from the animation?'))) return;
    await adminDelete('animation_images', img.id, { noUndo: true });
    await removeImage('animation-images', img.image_url);
  }

  async function drop(targetId) {
    if (!dragId || dragId === targetId) return;
    const list = [...images];
    const from = list.findIndex((i) => i.id === dragId);
    const to = list.findIndex((i) => i.id === targetId);
    list.splice(to, 0, list.splice(from, 1)[0]);
    await Promise.all(list.map((img, idx) => (img.sort_order !== idx ? adminUpdate('animation_images', img.id, { sort_order: idx }, { silent: true }) : null)));
    setDragId(null);
  }

  async function publish() {
    const { data: existing } = await supabase.from('animation_settings').select('id').limit(1);
    if (existing?.[0]) await adminUpdate('animation_settings', existing[0].id, { settings: cfg });
    else await adminCreate('animation_settings', { settings: cfg }, { silent: true });
    toast('Published. The live site updates immediately.');
  }

  const move = (i, d) => {
    const s = [...cfg.scenes];
    const j = i + d;
    if (j < 0 || j >= s.length) return;
    [s[i], s[j]] = [s[j], s[i]];
    setCfg({ ...cfg, scenes: s });
  };
  const toggleScene = (name) => {
    const has = cfg.scenes.includes(name);
    if (has && cfg.scenes.length === 1) return;
    setCfg({ ...cfg, scenes: has ? cfg.scenes.filter((s) => s !== name) : [...cfg.scenes, name] });
  };

  if (!cfg || isLoading) return <p>Loading…</p>;
  const set = (k, v) => setCfg({ ...cfg, [k]: v });

  return (
    <div className="grid gap-8 xl:grid-cols-2">
      <div className="space-y-8">
        <section>
          <h1 className="text-2xl font-extrabold uppercase">Animation <span className="text-brand-blue">Manager</span></h1>
          <p className="mt-1 text-sm text-navy-800/60">Fewer than 6 enabled images? The site falls back to product photos automatically.</p>

          <div
            className="mt-5 flex cursor-pointer flex-col items-center rounded-card border-2 border-dashed border-navy-800/20 bg-white p-8 text-center"
            onClick={() => fileRef.current.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}
          >
            <UploadCloud className="text-brand-blue" />
            <p className="mt-2 text-sm font-medium">{uploading ? 'Uploading…' : 'Drag and drop images, or click to browse'}</p>
            <p className="text-xs text-navy-800/50">JPG, PNG or WebP, max 5 MB each. Converted to WebP automatically.</p>
            <input ref={fileRef} type="file" multiple hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files)} />
          </div>

          <ul className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {images.map((img) => (
              <li key={img.id} draggable onDragStart={() => setDragId(img.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(img.id)}
                className={`rounded-2xl bg-white p-2 shadow-sm ${img.enabled ? '' : 'opacity-50'}`}>
                <img src={img.image_url} alt={img.alt || ''} className="aspect-[3/4] w-full cursor-grab rounded-xl object-cover" />
                <input className="field mt-2 !px-2 !py-1 text-xs" placeholder="Alt text" defaultValue={img.alt || ''}
                  onBlur={(e) => e.target.value !== (img.alt || '') && adminUpdate('animation_images', img.id, { alt: e.target.value }, { silent: true })} />
                <div className="mt-2 flex items-center justify-between text-xs">
                  <label className="flex items-center gap-1"><input type="checkbox" checked={img.enabled} onChange={(e) => adminUpdate('animation_images', img.id, { enabled: e.target.checked })} /> On</label>
                  <button aria-label="Delete image" onClick={() => remove(img)} className="text-red-600"><Trash2 size={14} /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-5 rounded-card bg-white p-6">
          <h2 className="font-semibold">Settings</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cfg.loop} onChange={(e) => set('loop', e.target.checked)} /> Loop continuously (off = play once and hold the last scene)</label>

          <div>
            <p className="mb-2 text-xs font-medium">Scenes and order</p>
            <ul className="space-y-2">
              {cfg.scenes.map((s, i) => (
                <li key={s} className="flex items-center justify-between rounded-xl bg-offwhite px-3 py-2 text-sm capitalize">
                  {i + 1}. {s}
                  <span className="flex gap-1">
                    <button onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={14} /></button>
                    <button onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={14} /></button>
                    <button onClick={() => toggleScene(s)} className="ml-2 text-xs text-red-600">Remove</button>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              {ALL_SCENES.filter((s) => !cfg.scenes.includes(s)).map((s) => (
                <button key={s} className="btn-outline !px-3 !py-1 !text-[10px] text-navy-800" onClick={() => toggleScene(s)}>+ {s}</button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Num label="Seconds per scene" value={cfg.secondsPerScene} min={2} onChange={(v) => set('secondsPerScene', v)} />
            <Num label="Speed" value={cfg.speed} step={0.1} onChange={(v) => set('speed', v)} />
            <Num label="Card size (px)" value={cfg.cardWidth} min={60} onChange={(v) => set('cardWidth', v)} />
            <Num label="Corner radius" value={cfg.cardRadius} onChange={(v) => set('cardRadius', v)} />
            <Num label="Rotation range (deg)" value={cfg.rotation} onChange={(v) => set('rotation', v)} />
            <Num label="Max cards, desktop" value={cfg.maxCardsDesktop} min={4} max={40} onChange={(v) => set('maxCardsDesktop', v)} />
            <Num label="Max cards, mobile" value={cfg.maxCardsMobile} min={4} max={20} onChange={(v) => set('maxCardsMobile', v)} />
          </div>

          <ModeFields title="Home page" mode={cfg.home} onChange={(m) => set('home', m)} />
          <ModeFields title="Inner pages" mode={cfg.inner} onChange={(m) => set('inner', m)} />

          <button className="btn-primary" onClick={publish}>Save and Publish</button>
        </section>
      </div>

      <section className="xl:sticky xl:top-24 xl:self-start">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Live preview</h2>
          <div className="flex gap-2 text-xs">
            <button className={`rounded-pill px-3 py-1 ${previewHome ? 'bg-brand-blue text-white' : 'bg-white'}`} onClick={() => setPreviewHome(true)}>Home</button>
            <button className={`rounded-pill px-3 py-1 ${!previewHome ? 'bg-brand-blue text-white' : 'bg-white'}`} onClick={() => setPreviewHome(false)}>Inner</button>
          </div>
        </div>
        <div className="relative h-[520px] overflow-hidden rounded-card bg-white">
          <LivingBackground contained config={cfg} images={images} isHome={previewHome} />
          <div className="relative z-10 flex h-full items-center justify-center">
            <p className="font-display text-6xl font-extrabold tracking-[0.12em]">3<span className="text-brand-blue">TN</span></p>
          </div>
        </div>
      </section>
    </div>
  );
}
