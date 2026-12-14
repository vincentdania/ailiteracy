/** Fills {{placeholders}}. Unknown placeholders become empty strings. */
export function fillPlaceholders(template: string, variables: Record<string, string>) {
  return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => variables[key] ?? "");
}

function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function safeHref(url: string) {
  return /^(https?:|mailto:)/i.test(url) ? url : "#";
}

function inlineHtml(text: string) {
  return escapeHtml(text)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) => `<a href="${escapeHtml(safeHref(url.replace(/&amp;/g, "&")))}" style="color:#10294f;font-weight:600">${label}</a>`)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

/** A paragraph that is only a link becomes a button. */
function paragraphHtml(paragraph: string) {
  const button = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(paragraph.trim());
  if (button?.[1] && button[2]) {
    return `<p style="margin:24px 0"><a href="${escapeHtml(safeHref(button[2]))}" style="display:inline-block;background:#10294f;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px">${escapeHtml(button[1])}</a></p>`;
  }
  return `<p style="margin:0 0 16px">${inlineHtml(paragraph).replace(/\n/g, "<br>")}</p>`;
}

/**
 * Turns a filled template body into email HTML and plain text.
 * Variables are escaped before they reach HTML, so student names cannot inject markup.
 */
export function renderEmail(body: string) {
  const paragraphs = body.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const html = `<!doctype html><html><body style="margin:0;background:#faf7f2;font-family:Arial,Helvetica,sans-serif;color:#10294f">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
<p style="margin:0 0 24px;font-weight:700;letter-spacing:.08em;font-size:14px">HYRAX · LEARN</p>
<div style="background:#ffffff;border:1px solid #e5ded4;border-radius:14px;padding:28px;font-size:16px;line-height:1.6">${paragraphs.map(paragraphHtml).join("\n")}</div>
<p style="margin:20px 0 0;font-size:13px;color:#4d5768">Learn Hyrax · learn.hyrax.ng</p>
</div></body></html>`;
  const text = paragraphs
    .map((paragraph) => paragraph.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, "$1: $2").replace(/\*\*([^*]+)\*\*/g, "$1"))
    .join("\n\n");
  return { html, text };
}
