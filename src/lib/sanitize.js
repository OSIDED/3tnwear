import DOMPurify from 'dompurify';

// All rich text from the database passes through here before rendering.
export const clean = (html) =>
  DOMPurify.sanitize(html || '', {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'a', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'span'],
    ALLOWED_ATTR: ['href', 'target', 'rel'],
  });
