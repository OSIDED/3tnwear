import { useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { uploadImage } from '../../lib/image.js';
import { toast } from '../../store/uiStore.js';

// Single-image field: compresses to WebP, uploads to a bucket, returns the URL.
export default function ImageUpload({ value, onChange, bucket = 'site-media', folder = '', label = 'Upload image' }) {
  const input = useRef();
  const [busy, setBusy] = useState(false);

  async function pick(file) {
    if (!file) return;
    setBusy(true);
    try {
      const { url } = await uploadImage(file, bucket, folder);
      onChange(url);
    } catch (e) {
      toast(e.message, { kind: 'error' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {value ? (
        <img src={value} alt="" className="h-16 w-16 rounded-xl object-cover" />
      ) : (
        <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-offwhite text-muted"><ImagePlus size={20} /></div>
      )}
      <div className="flex flex-col items-start gap-1">
        <button type="button" className="btn-outline !px-4 !py-1.5 !text-xs text-navy-800" onClick={() => input.current.click()} disabled={busy}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : label}
        </button>
        {value && <button type="button" className="text-xs text-red-600" onClick={() => onChange('')}>Remove</button>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => pick(e.target.files[0])} />
    </div>
  );
}
