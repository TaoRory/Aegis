import { siteHref, type SiteLang } from "@/content/main/routes";
import { hubCopy, type ToolId } from "@/content/main/tools/hub";
import { reportCopy } from "@/content/main/tools/report";
import { fill } from "@/lib/fill";

import { REPORT_TTL_DAYS } from "./report";

/** Địa chỉ đầy đủ của trang báo cáo. `base` là tên miền của website (siteConfig.url), không lấy từ header của yêu cầu. */
export function reportUrl(base: string, lang: SiteLang, id: string) {
  return `${base.replace(/\/$/, "")}${siteHref(lang, "report", `/${id}`)}`;
}

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Email gửi liên kết báo cáo: chỉ chữ cố định và liên kết, không kèm nội dung khách đã nhập */
export function reportEmail(lang: SiteLang, tool: ToolId, url: string): { subject: string; text: string; html: string } {
  const t = reportCopy[lang].email;
  const values = { tool: hubCopy[lang].tools[tool].name, days: REPORT_TTL_DAYS };
  const intro = fill(t.intro, values);
  const keep = fill(t.keep, values);
  const text = [intro, "", `${t.open}: ${url}`, "", keep, "", t.noLead, "", t.ignore, "", t.sign].join("\n");
  const p = (line: string) => `<p style="margin:0 0 16px">${escapeHtml(line)}</p>`;
  const html = `<div style="font-family:sans-serif;font-size:16px;line-height:1.55;max-width:560px">${p(intro)}<p style="margin:0 0 16px"><a href="${escapeHtml(url)}"><strong>${escapeHtml(t.open)}</strong></a><br><span style="font-size:13px;word-break:break-all">${escapeHtml(url)}</span></p>${p(keep)}${p(t.noLead)}${p(t.ignore)}${p(t.sign)}</div>`;
  return { subject: fill(t.subject, values), text, html };
}
