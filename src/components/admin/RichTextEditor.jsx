import { useEffect, useRef } from 'react';
import { Bold, Italic, Link2, List, ListOrdered, Heading2 } from 'lucide-react';
import { clean } from '../../lib/sanitize.js';

// Minimal rich text editor. Output is sanitized on every change and again on render.
export default function RichTextEditor({ value, onChange }) {
  const ref = useRef();
  useEffect(() => { if (ref.current && ref.current.innerHTML !== (value || '')) ref.current.innerHTML = clean(value); }, []); // eslint-disable-line

  const cmd = (c, arg) => { document.execCommand(c, false, arg); onChange(clean(ref.current.innerHTML)); };
  const Btn = ({ onClick, label, children }) => (
    <button type="button" aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick} className="rounded-lg p-2 hover:bg-offwhite">{children}</button>
  );
  return (
    <div className="rounded-xl border border-navy-800/15 bg-white">
      <div className="flex gap-1 border-b border-navy-800/10 p-1">
        <Btn label="Heading" onClick={() => cmd('formatBlock', 'h3')}><Heading2 size={16} /></Btn>
        <Btn label="Bold" onClick={() => cmd('bold')}><Bold size={16} /></Btn>
        <Btn label="Italic" onClick={() => cmd('italic')}><Italic size={16} /></Btn>
        <Btn label="Bulleted list" onClick={() => cmd('insertUnorderedList')}><List size={16} /></Btn>
        <Btn label="Numbered list" onClick={() => cmd('insertOrderedList')}><ListOrdered size={16} /></Btn>
        <Btn label="Link" onClick={() => { const u = window.prompt('Link URL (https://…)'); if (u && /^(https?:|mailto:|\/)/.test(u)) cmd('createLink', u); }}><Link2 size={16} /></Btn>
      </div>
      <div ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" className="prose-3tn min-h-[120px] p-3 text-sm outline-none" onInput={() => onChange(clean(ref.current.innerHTML))} />
    </div>
  );
}
