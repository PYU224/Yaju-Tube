// DOMPurifyでのサニタイズ関係
import DOMPurify from 'dompurify';

// 動画の説明文は任意のインスタンスから届く信頼できないHTMLなので、Markdownの
// 表示に必要なものだけを許可する。DOMPurifyの既定ではstyleやformも通り、
// アプリの画面を書き換えたり、偽の入力欄を表示したりできてしまう。
const ALLOWED_TAGS = [
  'a', 'b', 'blockquote', 'br', 'code', 'del', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'hr', 'i', 'img', 'li', 'ol', 'p', 'pre', 's', 'strong', 'sub', 'sup',
  'table', 'tbody', 'td', 'th', 'thead', 'tr', 'u', 'ul',
];
const ALLOWED_ATTR = ['align', 'alt', 'colspan', 'href', 'rel', 'rowspan', 'src', 'start', 'target', 'title'];

// フック設定を一度だけ実行
let initialized = false;

export function initializeDOMPurify() {
  if (initialized) return;

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.hasAttribute('target')) {
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });

  initialized = true;
}

export function sanitizeHtml(html: string): string {
  initializeDOMPurify();
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
}
