import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Trash2, UploadCloud } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient.js';
import { uploadImage, validateImage } from '../../lib/image.js';
import { logAction } from '../../lib/audit.js';
import { toast, confirmDialog } from '../../store/uiStore.js';

const BUCKETS = ['site-media', 'product-images', 'animation-images'];

// Browse, upload (auto WebP, 5 MB limit, EXIF stripped), copy URL and delete.
export default function MediaLibrary() {
  const qc = useQueryClient();
  const [bucket, setBucket] = useState('site-media');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef();

  const { data: files = [], isLoading } = useQuery({
    queryKey: ['admin', 'media', bucket],
    queryFn: async () => {
      const { data } = await supabase.storage.from(bucket).list('', { limit: 500, sortBy: { column: 'created_at', order: 'desc' } });
      return (data ?? []).filter((f) => f.id).map((f) => ({ name: f.name, size: f.metadata?.size, url: supabase.storage.from(bucket).getPublicUrl(f.name).data.publicUrl }));
    },
  });

  async function upload(list) {
    setBusy(true);
    for (const f of Array.from(list)) {
      try { validateImage(f); await uploadImage(f, bucket); await logAction('upload', `storage:${bucket}`, f.name); }
      catch (e) { toast(`${f.name}: ${e.message}`, { kind: 'error' }); }
    }
    setBusy(false);
    qc.invalidateQueries({ queryKey: ['admin', 'media'] });
  }

  async function remove(f) {
    if (!(await confirmDialog(`Delete ${f.name}? Pages using it will show a broken image.`))) return;
    const { error } = await supabase.storage.from(bucket).remove([f.name]);
    if (error) return toast('Could not delete.', { kind: 'error' });
    await logAction('delete', `storage:${bucket}`, f.name);
    qc.invalidateQueries({ queryKey: ['admin', 'media'] });
  }

  const shown = files.filter((f) => !q || f.name.includes(q));
  return (
    <div>
      <h1 className="text-2xl font-extrabold uppercase">Media library</h1>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <select className="field max-w-[200px]" value={bucket} onChange={(e) => setBucket(e.target.value)}>{BUCKETS.map((b) => <option key={b}>{b}</option>)}</select>
        <input className="field max-w-xs" placeholder="Search file name" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary !py-2" onClick={() => fileRef.current.click()} disabled={busy}><UploadCloud size={14} /> {busy ? 'Uploading…' : 'Upload'}</button>
        <input ref={fileRef} type="file" multiple hidden accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
      </div>
      <p className="mt-2 text-xs text-navy-800/50">JPG, PNG, WebP or AVIF, max 5 MB. Converted to WebP; metadata (EXIF/GPS) is stripped. SVG is not allowed.</p>
      <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {isLoading && <li className="skeleton aspect-square" />}
        {shown.map((f) => (
          <li key={f.name} className="rounded-2xl bg-white p-2">
            <img src={f.url} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
            <div className="mt-2 flex justify-between">
              <button aria-label="Copy URL" onClick={() => { navigator.clipboard?.writeText(f.url); toast('URL copied'); }}><Copy size={14} /></button>
              <span className="text-[10px] text-navy-800/50">{f.size ? `${Math.round(f.size / 1024)} KB` : ''}</span>
              <button aria-label="Delete" className="text-red-600" onClick={() => remove(f)}><Trash2 size={14} /></button>
            </div>
          </li>
        ))}
      </ul>
      {!isLoading && shown.length === 0 && <p className="mt-6 text-sm text-navy-800/50">No images.</p>}
    </div>
  );
}
