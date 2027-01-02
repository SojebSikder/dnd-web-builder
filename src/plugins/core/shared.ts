import { advancedFields, styleFields } from "../../core/fields";
import { escapeAttr, escapeHtml, safeUrl, sanitizeHtml } from "../../core/html";
import type { FieldSchema, RenderContext, SectionNode } from "../../core/types";

/** content fields + shared style + advanced fields */
export function withCommon(fields: FieldSchema[]): FieldSchema[] {
  return [...fields, ...styleFields, ...advancedFields];
}

export function str(v: unknown, fallback = ""): string {
  if (typeof v === "string") return v;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return fallback;
}

export function pick<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  const s = str(v);
  return (allowed as readonly string[]).includes(s) ? (s as T) : fallback;
}

export function num(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export const isEditor = (ctx: RenderContext) => ctx.mode === "editor";

const PLACEHOLDER_SVG =
  '<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5L5 20"/></svg>';

/** Neutral media placeholder, only rendered in editor mode. */
export function mediaPlaceholder(ctx: RenderContext, label = "Add an image", className = ""): string {
  if (!isEditor(ctx)) return "";
  return `<div class="wb-media-placeholder ${escapeAttr(className)}" data-wb-editor-only="">${PLACEHOLDER_SVG}<span>${escapeHtml(label)}</span></div>`;
}

export interface ImgOptions {
  className?: string;
  eager?: boolean;
  style?: string;
  sizes?: string;
}

/** `<img>` with lazy loading (or eager + fetchpriority=high). Empty string when the URL is unsafe/empty. */
export function img(src: unknown, alt: unknown, opts: ImgOptions = {}): string {
  const url = safeUrl(src, "");
  if (!url || url === "#") return "";
  const loading = opts.eager ? ` fetchpriority="high" decoding="async"` : ` loading="lazy" decoding="async"`;
  return (
    `<img src="${escapeAttr(url)}" alt="${escapeAttr(str(alt))}"` +
    (opts.className ? ` class="${escapeAttr(opts.className)}"` : "") +
    (opts.style ? ` style="${escapeAttr(opts.style)}"` : "") +
    (opts.sizes ? ` sizes="${escapeAttr(opts.sizes)}"` : "") +
    `${loading}>`
  );
}

export type ButtonStyle = "primary" | "secondary" | "link";

export function button(label: unknown, link: unknown, style: ButtonStyle = "primary"): string {
  const text = str(label).trim();
  if (!text) return "";
  return `<a class="wb-button wb-button--${style}" href="${escapeAttr(safeUrl(link))}">${escapeHtml(text)}</a>`;
}

export function richText(html: unknown, className = "wb-richtext"): string {
  const clean = sanitizeHtml(str(html));
  if (!clean.trim()) return "";
  return `<div class="${escapeAttr(className)}">${clean}</div>`;
}

export function heading(text: unknown, tag: "h1" | "h2" | "h3" | "h4" = "h2", className = "wb-heading"): string {
  const t = str(text).trim();
  if (!t) return "";
  return `<${tag} class="${escapeAttr(className)}">${escapeHtml(t)}</${tag}>`;
}

export function paragraph(text: unknown, className = "wb-text"): string {
  const t = str(text).trim();
  if (!t) return "";
  return `<p class="${escapeAttr(className)}">${escapeHtml(t).replace(/\r?\n/g, "<br>")}</p>`;
}

const YT_RE =
  /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/i;
const VIMEO_RE = /vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d{5,})/i;
const FILE_RE = /\.(mp4|webm|ogg|ogv|mov|m4v)(?:[?#]|$)/i;

export type VideoSource =
  | { kind: "youtube"; id: string; embed: string }
  | { kind: "vimeo"; id: string; embed: string }
  | { kind: "file"; src: string }
  | null;

export function parseVideoUrl(url: unknown): VideoSource {
  const u = safeUrl(url, "");
  if (!u || u === "#") return null;
  const yt = YT_RE.exec(u);
  if (yt) return { kind: "youtube", id: yt[1]!, embed: `https://www.youtube-nocookie.com/embed/${yt[1]}` };
  const vm = VIMEO_RE.exec(u);
  if (vm) return { kind: "vimeo", id: vm[1]!, embed: `https://player.vimeo.com/video/${vm[1]}` };
  if (FILE_RE.test(u)) return { kind: "file", src: u };
  return null;
}

/** Responsive 16:9 video embed (YouTube / Vimeo / video file). */
export function videoEmbed(url: unknown, title: unknown, ctx: RenderContext, opts: { autoplay?: boolean } = {}): string {
  const v = parseVideoUrl(url);
  if (!v) return mediaPlaceholder(ctx, "Paste a YouTube, Vimeo or .mp4 URL", "wb-video__placeholder");
  const t = escapeAttr(str(title, "Video") || "Video");
  if (v.kind === "file") {
    // autoplay: silent looping background-style video (browsers only autoplay muted video)
    const attrs = opts.autoplay ? "autoplay muted loop playsinline" : 'controls playsinline preload="metadata"';
    return `<div class="wb-video"><video src="${escapeAttr(v.src)}" ${attrs} title="${t}"></video></div>`;
  }
  return (
    `<div class="wb-video"><iframe src="${escapeAttr(v.embed)}" title="${t}" loading="lazy" ` +
    `allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen ` +
    `referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
  );
}

export const ASPECTS = ["auto", "1/1", "4/3", "3/2", "16/9", "3/4"] as const;
export type Aspect = (typeof ASPECTS)[number];

// ---------------------------------------------------------------------------
// block composition
// ---------------------------------------------------------------------------

export type FlowAlign = "left" | "center" | "right";

/**
 * Blocks rendered as a "flow": full-width blocks stacked vertically, while consecutive buttons sit
 * side by side. `align` also aligns the buttons row.
 */
export function flow(ctx: RenderContext, section: SectionNode, align?: FlowAlign, className = ""): string {
  const cls = ["wb-flow", align ? `wb-flow--${align}` : "", className].filter(Boolean).join(" ");
  return `<div class="${escapeAttr(cls)}">${ctx.renderBlocks(section)}</div>`;
}

/** Plain text (newlines kept) → the sanitized HTML a `text` block stores. */
export function textToHtml(text: unknown): string {
  const t = str(text).trim();
  if (!t) return "";
  return `<p>${escapeHtml(t).replace(/\r?\n/g, "<br>")}</p>`;
}

/** A `{type, settings}` block spec with a deterministic id derived from the section id. */
export interface BlockSpec {
  type: string;
  settings: Record<string, unknown>;
}

/** Turns specs into block nodes whose ids are stable across renders (upgrades run during SSR too). */
export function upgradeBlocks(sectionId: string, specs: (BlockSpec | null | false | undefined | "" | 0)[]) {
  return specs
    .filter((b): b is BlockSpec => !!b)
    .map((b, i) => ({ id: `b_${sectionId}_u${i + 1}`, type: b.type, settings: b.settings }));
}

/** `settings[key]`, or the legacy schema default when the key was never set. */
export function legacy(settings: Record<string, unknown>, key: string, fallback: unknown): unknown {
  return Object.prototype.hasOwnProperty.call(settings, key) ? settings[key] : fallback;
}

/** Copy of `settings` without `keys`. */
export function omit(settings: Record<string, unknown>, keys: string[]): Record<string, unknown> {
  const out = { ...settings };
  for (const k of keys) delete out[k];
  return out;
}

// ---------------------------------------------------------------------------
// carousel
// ---------------------------------------------------------------------------

const CHEVRON = (d: string) =>
  `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;

export interface CarouselOptions {
  /** the scrolling content: a `.wb-blocks` list (from `ctx.renderBlocks`) or any list of slides */
  track: string;
  label: string;
  /** slides visible at full width (fewer on narrow containers via CSS) */
  perView?: number;
  gap?: number;
  arrows?: boolean;
  dots?: boolean;
  loop?: boolean;
  /** autoplay interval in ms (0 = off); only emitted in live mode */
  autoplay?: number;
  /** "inside" overlays arrows on the slides (slideshows); "outside" puts them beside the dots */
  controls?: "inside" | "outside";
  className?: string;
}

/**
 * Carousel markup understood by `dnd-web-builder/runtime` (arrows, dots, autoplay). Without the
 * runtime it degrades to a swipeable scroll-snap strip.
 */
export function carouselMarkup(ctx: RenderContext, o: CarouselOptions): string {
  const perView = num(o.perView, 1, 6, 1);
  const gap = num(o.gap, 0, 96, 16);
  const controls = o.controls ?? "outside";
  const autoplay = !isEditor(ctx) && o.autoplay && o.autoplay >= 1000 ? Math.round(o.autoplay) : 0;
  const arrows = o.arrows !== false;
  const dots = o.dots !== false;
  const prev = `<button type="button" class="wb-carousel__arrow wb-carousel__arrow--prev" data-wb-carousel-prev aria-label="Previous slide">${CHEVRON("m15 18-6-6 6-6")}</button>`;
  const next = `<button type="button" class="wb-carousel__arrow wb-carousel__arrow--next" data-wb-carousel-next aria-label="Next slide">${CHEVRON("m9 18 6-6-6-6")}</button>`;
  const cls = ["wb-carousel", `wb-carousel--controls-${controls}`, o.className ?? ""].filter(Boolean).join(" ");
  return (
    `<div class="${escapeAttr(cls)}" data-wb-carousel role="region" aria-roledescription="carousel" aria-label="${escapeAttr(o.label)}"` +
    (autoplay ? ` data-autoplay="${autoplay}"` : "") +
    (o.loop ? " data-loop" : "") +
    ` style="--wb-per-view: ${perView}; --wb-gap: ${gap}px">` +
    `<div class="wb-carousel__viewport">` +
    `<div class="wb-carousel__track" data-wb-carousel-track tabindex="0">${o.track}</div>` +
    (arrows && controls === "inside" ? prev + next : "") +
    `</div>` +
    (arrows && controls === "outside" ? `<div class="wb-carousel__nav">${prev}${dots ? `<div class="wb-carousel__dots" data-wb-carousel-dots></div>` : ""}${next}</div>` : "") +
    (dots && !(arrows && controls === "outside") ? `<div class="wb-carousel__dots" data-wb-carousel-dots></div>` : "") +
    `</div>`
  );
}

export const carouselFields: FieldSchema[] = [
  { key: "perView", label: "Slides per view (desktop)", type: "range", min: 1, max: 6, step: 1, default: 1 },
  { key: "gap", label: "Gap", type: "range", min: 0, max: 64, step: 4, unit: "px", default: 16 },
  { key: "arrows", label: "Show arrows", type: "boolean", default: true },
  { key: "dots", label: "Show dots", type: "boolean", default: true },
  { key: "loop", label: "Loop", type: "boolean", default: false },
  { key: "autoplay", label: "Autoplay", type: "boolean", default: false, help: "Paused while hovered or focused; off when the visitor prefers reduced motion." },
  {
    key: "interval",
    label: "Autoplay interval",
    type: "range",
    min: 2,
    max: 15,
    step: 1,
    unit: "s",
    default: 5,
    visibleIf: (s) => s.autoplay === true,
  },
];

/** Reads `carouselFields` settings into `CarouselOptions`. */
export function carouselOptions(s: Record<string, unknown>): Omit<CarouselOptions, "track" | "label"> {
  return {
    perView: num(s.perView, 1, 6, 1),
    gap: num(s.gap, 0, 64, 16),
    arrows: s.arrows !== false,
    dots: s.dots !== false,
    loop: s.loop === true,
    autoplay: s.autoplay === true ? num(s.interval, 2, 15, 5) * 1000 : 0,
  };
}
