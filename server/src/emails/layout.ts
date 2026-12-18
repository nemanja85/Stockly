export type EmailContent = {
  subject: string;
  text: string;
  html: string;
};

const htmlEscapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => htmlEscapes[character]);
}

export function assertHttpUrl(value: string): string {
  const url = new URL(value);

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`Email links must use http or https, got ${url.protocol}`);
  }

  return url.toString();
}

export function formatDate(date: Date): string {
  return date.toUTCString();
}

type Paragraph = string | { button: { label: string; url: string } };

export function renderHtml(heading: string, paragraphs: Paragraph[]): string {
  const body = paragraphs
    .map((paragraph) => {
      if (typeof paragraph === 'string') {
        return `<p style="margin:0 0 16px;line-height:1.5;">${escapeHtml(paragraph)}</p>`;
      }

      const { label, url } = paragraph.button;

      return `<p style="margin:24px 0;"><a href="${escapeHtml(url)}" style="display:inline-block;background:#0f172a;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">${escapeHtml(label)}</a></p>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(heading)}</title></head>
<body style="margin:0;background:#f8fafc;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:32px;">
<tr><td>
<p style="margin:0 0 8px;font-size:14px;font-weight:600;color:#2563eb;">Stockly</p>
<h1 style="margin:0 0 24px;font-size:22px;">${escapeHtml(heading)}</h1>
${body}
</td></tr>
</table>
<p style="margin:16px 0 0;font-size:12px;color:#64748b;">Stockly · Product &amp; Inventory Management</p>
</td></tr>
</table>
</body>
</html>`;
}
