import DOMPurify from 'dompurify';

const DEFAULT_ALLOWED_TAGS = [
  'strong',
  'em',
  'b',
  'i',
  'p',
  'br',
  'div',
  'span',
  'h3',
  'h4'
];

const DEFAULT_ALLOWED_ATTR = ['class', 'style'];

export function sanitizeHtml(html = '', options = {}) {
  return DOMPurify.sanitize(String(html ?? ''), {
    ALLOWED_TAGS: DEFAULT_ALLOWED_TAGS,
    ALLOWED_ATTR: DEFAULT_ALLOWED_ATTR,
    ...options
  });
}

export default sanitizeHtml;
