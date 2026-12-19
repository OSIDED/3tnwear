import { clean } from '../../lib/sanitize.js';

// The only place rich text is injected into the DOM, always sanitized first.
export default function Rich({ html, className = '' }) {
  return <div className={`prose-3tn ${className}`} dangerouslySetInnerHTML={{ __html: clean(html) }} />;
}
