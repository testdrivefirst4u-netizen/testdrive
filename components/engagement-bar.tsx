"use client";

import { useEffect, useState } from "react";
import { Eye, Link2, Check, Share2 } from "lucide-react";

type Kind = "vehicle" | "blog" | "news";
const SITE = "https://www.testdrivefirst.com";

/* Brand marks (lucide no longer ships brand icons). */
const Icons = {
  whatsapp: (
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.8 14.03c-.24.68-1.42 1.32-1.96 1.37-.5.05-.97.23-3.27-.68-2.77-1.09-4.52-3.93-4.66-4.11-.13-.18-1.1-1.47-1.1-2.8 0-1.33.7-1.99.95-2.26.24-.27.53-.34.71-.34h.51c.16 0 .38-.06.6.46.23.54.77 1.87.84 2.01.07.13.11.29.02.47-.09.18-.13.29-.27.45-.13.16-.28.36-.4.48-.13.13-.27.28-.12.55.16.27.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.13.43.11.58-.07.16-.18.67-.78.85-1.05.18-.27.36-.22.6-.13.25.09 1.57.74 1.84.88.27.13.45.2.51.31.07.11.07.65-.17 1.32Z" />
  ),
  facebook: (
    <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94Z" />
  ),
  x: <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.2h1.7L7.4 4.72H5.58L16.67 19.2Z" />,
  telegram: (
    <path d="M21.94 4.66 18.9 19.01c-.23 1.01-.83 1.26-1.68.79l-4.63-3.41-2.23 2.15c-.25.25-.46.46-.94.46l.33-4.71 8.58-7.75c.37-.33-.08-.52-.58-.19L7.13 13.03 2.56 11.6c-.99-.31-1.01-.99.21-1.47l17.86-6.88c.83-.31 1.55.19 1.31 1.41Z" />
  ),
  linkedin: (
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
  ),
  instagram: (
    <path d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16ZM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0Zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.41-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88Z" />
  ),
};

const COLORS: Record<keyof typeof Icons, string> = {
  whatsapp: "hover:bg-[#25D366]",
  facebook: "hover:bg-[#1877F2]",
  x: "hover:bg-black",
  telegram: "hover:bg-[#229ED9]",
  linkedin: "hover:bg-[#0A66C2]",
  instagram: "hover:bg-gradient-to-tr hover:from-[#f9ce34] hover:via-[#ee2a7b] hover:to-[#6228d7]",
};

function shareHref(net: Exclude<keyof typeof Icons, "instagram">, url: string, text: string) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  switch (net) {
    case "whatsapp": return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
    case "facebook": return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    case "x": return `https://twitter.com/intent/tweet?url=${u}&text=${t}`;
    case "telegram": return `https://t.me/share/url?url=${u}&text=${t}`;
    case "linkedin": return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
  }
}

/**
 * View counter + share buttons for blog posts, news articles and vehicle pages.
 * Records the visit (one per visitor per 30 min, server-side) and shows the live count.
 */
export function EngagementBar({
  kind, id, path, title, initialViews = 0, tone = "light", label = "Share",
}: {
  kind: Kind; id: string; path: string; title: string; initialViews?: number; tone?: "light" | "dark"; label?: string;
}) {
  const [views, setViews] = useState(initialViews);
  const [toast, setToast] = useState<string | null>(null);
  const [canNative, setCanNative] = useState(false);
  const url = `${SITE}${path}`;

  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
    fetch("/api/views", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, ids: [id] }), keepalive: true,
    })
      .then((r) => (r.status === 200 ? r.json() : null))
      .then((d) => { const n = d?.counts?.[id]; if (typeof n === "number") setViews(n); })
      .catch(() => {});
  }, [kind, id]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function copy(msg = "Link copied") {
    try { await navigator.clipboard.writeText(url); } catch {
      const el = document.createElement("textarea"); el.value = url; document.body.appendChild(el); el.select();
      document.execCommand("copy"); el.remove();
    }
    setToast(msg);
  }

  async function native() {
    try { await navigator.share({ title, text: title, url }); } catch { /* user closed the sheet */ }
  }

  // Instagram has no web share link: use the phone's share sheet, otherwise copy the link.
  async function instagram() {
    if (canNative) return native();
    await copy("Link copied — paste it in your Instagram story, post or bio");
  }

  const dark = tone === "dark";
  const btn = `relative flex items-center justify-center ${dark ? "w-9 h-9" : "w-8 h-8"} rounded-full border transition-colors hover:text-white hover:border-transparent ${
    dark ? "bg-white/10 border-white/15 text-white/85" : "bg-white border-slate-200 text-slate-600"
  }`;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <span className={`flex items-center gap-1.5 text-xs font-semibold ${dark ? "text-blue-200" : "text-slate-500"}`}>
        <Eye className="w-4 h-4" />
        {Math.max(views, 1).toLocaleString("en-IN")} {Math.max(views, 1) === 1 ? "view" : "views"}
      </span>

      <div className={`flex items-center flex-wrap ${dark ? "gap-1.5" : "gap-1"}`} aria-label={label}>
        {dark && <span className="text-xs font-semibold mr-0.5 text-blue-200">{label}</span>}
        {(["whatsapp", "facebook", "x", "telegram", "linkedin"] as const).map((net) => (
          <a
            key={net}
            href={shareHref(net, url, title)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share on ${net === "x" ? "X" : net[0].toUpperCase() + net.slice(1)}`}
            className={`${btn} ${COLORS[net]}`}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden>{Icons[net]}</svg>
          </a>
        ))}
        <button type="button" onClick={instagram} aria-label="Share on Instagram" className={`${btn} ${COLORS.instagram}`}>
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden>{Icons.instagram}</svg>
        </button>
        <button type="button" onClick={() => copy()} aria-label="Copy link" className={`${btn} hover:bg-slate-700`}>
          {toast === "Link copied" ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
        </button>
        {canNative && (
          <button type="button" onClick={native} aria-label="More sharing options" className={`${btn} hover:bg-blue-700`}>
            <Share2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {toast && (
        <div role="status" className="fixed bottom-24 sm:bottom-8 left-1/2 -translate-x-1/2 z-[100] rounded-xl bg-slate-900 text-white text-sm font-medium px-4 py-2.5 shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
