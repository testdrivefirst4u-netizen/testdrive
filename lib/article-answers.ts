// "Quick answer" box and FAQs inside news/blog articles. They live in the article HTML itself, so editors
// can change them in the admin editor, and the page builds its FAQPage data from the same visible text.
export type Faq = { question: string; answer: string };

export const FAQ_HEADING = "Frequently asked questions";

const esc = (s: string) => s.replace(/&(?!\w+;)/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const text = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

export const hasAnswers = (html: string) => html.includes("<strong>Quick answer:</strong>") || html.includes(`<h2>${FAQ_HEADING}</h2>`);

/** Adds the quick answer at the top and the FAQs just before the sources line (or at the end). */
export function withAnswers(html: string, quickAnswer?: string | null, faqs: Faq[] = []): string {
  if (hasAnswers(html)) return html;
  const good = faqs.filter((f) => f?.question && f?.answer).slice(0, 5);
  const top = quickAnswer ? `<blockquote><p><strong>Quick answer:</strong> ${esc(quickAnswer)}</p></blockquote>\n` : "";
  const block = good.length
    ? `<h2>${FAQ_HEADING}</h2>\n${good.map((f) => `<h3>${esc(f.question)}</h3>\n<p>${esc(f.answer)}</p>`).join("\n")}\n`
    : "";
  const at = html.lastIndexOf('<p class="sources">');
  return top + (at >= 0 ? html.slice(0, at) + block + html.slice(at) : html + block);
}

/** Reads the visible FAQ section back out of an article. */
export function articleFaqs(html: string): Faq[] {
  const start = html.search(new RegExp(`<h2[^>]*>\\s*${FAQ_HEADING}\\s*</h2>`, "i"));
  if (start < 0) return [];
  const section = html.slice(start).replace(/^<h2[\s\S]*?<\/h2>/i, "").split(/<h2[\s>]|<p class="sources"/i)[0];
  return section.split(/<h3[^>]*>/i).slice(1).flatMap((part) => {
    const [q, a = ""] = part.split(/<\/h3>/i);
    const faq = { question: text(q), answer: text(a) };
    return faq.question && faq.answer ? [faq] : [];
  });
}
