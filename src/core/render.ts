import { resolveSettings, styleAttr } from "./fields";
import { classNames, escapeAttr, escapeHtml, safeClassList } from "./html";
import { sectionAcceptsBlocks, type Registry } from "./registry";
import { upgradeSection } from "./upgrade";
import type {
  BlockNode,
  DataRequest,
  PageDocument,
  RenderContext,
  RenderOptions,
  ResolvedSection,
  SectionNode,
} from "./types";

const LOG_PREFIX = "[dnd-web-builder]";

function typeClass(type: string): string {
  return String(type)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-");
}

const isNameChar = (c: string): boolean =>
  /[A-Za-z0-9_-]/.test(c) || c.charCodeAt(0) >= 0x80;
const isHex = (c: string | undefined): boolean =>
  c !== undefined && /^[0-9a-fA-F]$/.test(c);
const isNewline = (c: string | undefined): boolean =>
  c === "\n" || c === "\r" || c === "\f";
const CSS_CLOSE: Record<string, string> = { "{": "}", "(": ")", "[": "]" };

/** Reads a CSS name (with escapes) starting at `i`: raw text, decoded value and end index. */
function readCssName(
  src: string,
  i: number,
): { raw: string; value: string; end: number } {
  const start = i;
  let value = "";
  while (i < src.length) {
    const c = src[i]!;
    if (c === "\\" && i + 1 < src.length && !isNewline(src[i + 1])) {
      let j = i + 1;
      if (isHex(src[j])) {
        let hex = "";
        while (hex.length < 6 && isHex(src[j])) hex += src[j++];
        if (src[j] === " " || src[j] === "\t" || isNewline(src[j]))
          j += src[j] === "\r" && src[j + 1] === "\n" ? 2 : 1;
        const code = parseInt(hex, 16);
        value +=
          code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)
            ? "�"
            : String.fromCodePoint(code);
      } else {
        value += src[j];
        j++;
      }
      i = j;
    } else if (isNameChar(c)) {
      value += c;
      i++;
    } else break;
  }
  return { raw: src.slice(start, i), value, end: i };
}

/**
 * Makes custom CSS safe to embed inside `[attr="id"] { ... }` so it can never leave its scope rule:
 * `<` is escaped (no `</style`), comments are removed, strings are always terminated, `{}` are
 * balanced (stray closers dropped, unclosed blocks closed), braces inside `()`/`[]` and unquoted
 * `url()` are dropped, and `@import` rules are removed. Nested rules / `@media` keep working.
 */
export function sanitizeScopedCss(css: string): string {
  // "<" never needs to appear in CSS; escaping every one also neutralises "</style"
  let src = css.replace(/</g, "\\3c ");
  let prev: string;
  do {
    prev = src;
    src = src.replace(/-->/g, "");
  } while (src !== prev);

  const n = src.length;
  const stack: string[] = [];
  let out = "";
  let i = 0;

  /** Reads a quoted string at `i`; the result is always terminated. */
  const readString = (): string => {
    const q = src[i]!;
    let s = q;
    i++;
    while (i < n) {
      const c = src[i]!;
      if (c === q) {
        i++;
        return s + q;
      }
      if (isNewline(c)) return s + q; // unescaped newline ends the (bad) string in browsers too
      if (c === "\\") {
        if (i + 1 >= n) {
          i++;
          break;
        }
        const step = src[i + 1] === "\r" && src[i + 2] === "\n" ? 3 : 2;
        s += src.slice(i, i + step);
        i += step;
        continue;
      }
      s += c;
      i++;
    }
    return s + q;
  };

  /** Skips a comment at `i` (an unterminated comment runs to the end). */
  const skipComment = (): void => {
    const end = src.indexOf("*/", i + 2);
    i = end === -1 ? n : end + 2;
  };

  while (i < n) {
    const c = src[i]!;

    if (c === "/" && src[i + 1] === "*") {
      skipComment();
      out += " ";
      continue;
    }
    if (c === '"' || c === "'") {
      out += readString();
      continue;
    }

    if (c === "@") {
      const name = readCssName(src, i + 1);
      i = name.end;
      if (name.value.toLowerCase() !== "import") {
        out += "@" + name.raw;
        continue;
      }
      // drop the whole @import rule: up to ";" (or a brace) at the same nesting level
      let depth = 0;
      while (i < n) {
        const d = src[i]!;
        if (d === "/" && src[i + 1] === "*") {
          skipComment();
          continue;
        }
        if (d === '"' || d === "'") {
          readString();
          continue;
        }
        if (d === "\\") {
          i += 2;
          continue;
        }
        if (d === "(" || d === "[") depth++;
        else if ((d === ")" || d === "]") && depth > 0) depth--;
        else if (depth === 0 && (d === "{" || d === "}")) break;
        else if (depth === 0 && d === ";") {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (isNameChar(c) || (c === "\\" && i + 1 < n && !isNewline(src[i + 1]))) {
      const name = readCssName(src, i);
      out += name.raw;
      i = name.end;
      if (src[i] === "(" && name.value.toLowerCase() === "url") {
        let j = i + 1;
        while (j < n && /[ \t\n\r\f]/.test(src[j]!)) j++;
        if (src[j] !== '"' && src[j] !== "'") {
          // unquoted url token: ends at the first unescaped ")"; keep no braces/quotes/parens inside
          out += "(";
          i++;
          while (i < n && src[i] !== ")") {
            const d = src[i]!;
            if (d === "\\" && i + 1 < n && !isNewline(src[i + 1])) {
              out += src.slice(i, i + 2);
              i += 2;
              continue;
            }
            if (!/["'(){}\\]/.test(d)) out += d;
            i++;
          }
          out += ")";
          i++;
        }
      }
      continue;
    }

    if (c === "\\") {
      // a backslash before a newline (or at the end) is not an escape: drop it
      i++;
      continue;
    }

    const top = stack[stack.length - 1];
    if (c === "{") {
      // braces inside () / [] are dropped: they would not nest the way they look
      if (top === undefined || top === "{") {
        stack.push(c);
        out += c;
      }
    } else if (c === "(" || c === "[") {
      stack.push(c);
      out += c;
    } else if (c === "}" || c === ")" || c === "]") {
      if (top !== undefined && CSS_CLOSE[top] === c) {
        stack.pop();
        out += c;
      }
    } else {
      out += c;
    }
    i++;
  }

  while (stack.length) out += CSS_CLOSE[stack.pop()!];
  return out;
}

/** Wraps custom CSS in a `<style>` scoped to the given attribute selector (see `sanitizeScopedCss`). */
export function scopedStyle(
  attr: "data-section-id" | "data-block-id",
  id: string,
  css: unknown,
): string {
  if (typeof css !== "string" || !css.trim()) return "";
  // CSS-escape anything that is not [A-Za-z0-9_-] (also keeps "<" out of the style element)
  const safeId = String(id).replace(
    /[^\w-]/g,
    (c) => `\\${c.codePointAt(0)!.toString(16)} `,
  );
  const body = sanitizeScopedCss(css);
  if (!body.trim()) return "";
  return `<style>[${attr}="${safeId}"] { ${body} }</style>`;
}

function createContext(
  registry: Registry,
  opts: RenderOptions | undefined,
): RenderContext {
  const mode = opts?.mode === "editor" ? "editor" : "live";
  const ctx: RenderContext = {
    mode,
    data: opts?.data ?? {},
    globals: opts?.globals ?? {},
    registry,
    renderBlocks: (section: SectionNode, scope?: Record<string, unknown>) =>
      renderBlocks(section, scope ? scopedContext(ctx, scope) : ctx),
  };
  if (typeof opts?.index === "number") ctx.sectionIndex = opts.index;
  return ctx;
}

/** Child context whose globals include `scope`; its own `renderBlocks` keeps the scope (nested blocks). */
function scopedContext(
  parent: RenderContext,
  scope: Record<string, unknown>,
): RenderContext {
  const ctx: RenderContext = {
    ...parent,
    globals: { ...parent.globals, ...scope },
    renderBlocks: (section: SectionNode, more?: Record<string, unknown>) =>
      renderBlocks(section, more ? scopedContext(ctx, more) : ctx),
  };
  return ctx;
}

function editorBox(kind: "unknown" | "error", text: string): string {
  return `<div class="wb-editor-placeholder wb-editor-placeholder--${kind}" role="note">${escapeHtml(text)}</div>`;
}

function renderBlock(block: BlockNode, ctx: RenderContext): string {
  const def = ctx.registry.block(block.type);
  const idAttr = escapeAttr(block.id);
  const typeAttr = escapeAttr(block.type);

  if (!def) {
    if (ctx.mode !== "editor") return "";
    return `<div class="wb-block wb-block--unknown" data-block-id="${idAttr}" data-block-type="${typeAttr}">${editorBox(
      "unknown",
      `Unknown block type "${block.type}"`,
    )}</div>`;
  }

  const settings = resolveSettings(
    def.schema,
    def.defaults,
    block.settings ?? {},
  );

  let inner: string;
  try {
    inner = def.render({ ...block, settings }, ctx);
    if (typeof inner !== "string") inner = "";
  } catch (err) {
    console.error(
      `${LOG_PREFIX} Error rendering block "${block.type}" (${block.id})`,
      err,
    );
    if (ctx.mode !== "editor") return "";
    inner = editorBox("error", `Error rendering block "${def.label}"`);
  }

  const style = styleAttr(settings);
  const cls = classNames(
    "wb-block",
    `wb-block--${typeClass(block.type)}`,
    safeClassList(settings.cssClass),
  );
  return (
    `<div class="${escapeAttr(cls)}" data-block-id="${idAttr}" data-block-type="${typeAttr}"` +
    (style ? ` style="${escapeAttr(style)}"` : "") +
    `>${scopedStyle("data-block-id", block.id, settings.customCss)}${inner}</div>`
  );
}

function renderBlocks(section: SectionNode, ctx: RenderContext): string {
  const blocks = Array.isArray(section?.blocks) ? section.blocks : [];
  const inner = blocks.map((b) => renderBlock(b, ctx)).join("");
  const empty = blocks.length === 0;
  const hint =
    empty &&
    ctx.mode === "editor" &&
    sectionAcceptsBlocks(ctx.registry.section(section.type))
      ? `<div class="wb-blocks-empty" data-wb-editor-only="">Drop blocks here</div>`
      : "";
  return `<div class="${empty ? "wb-blocks wb-blocks--empty" : "wb-blocks"}" data-blocks-for="${escapeAttr(section.id)}">${inner}${hint}</div>`;
}

function renderSectionWithContext(
  input: SectionNode,
  ctx: RenderContext,
): string {
  if (!input || typeof input !== "object") return "";
  // older nodes (e.g. settings that have since moved into blocks) render in their current shape
  const section = upgradeSection(input, ctx.registry);
  const editor = ctx.mode === "editor";
  if (section.hidden && !editor) return "";
  const idAttr = escapeAttr(section.id);
  const typeAttr = escapeAttr(section.type);
  const def = ctx.registry.section(section.type);

  if (!def) {
    if (!editor) return "";
    return `<section class="wb-section wb-section--unknown${section.hidden ? " wb-section--hidden" : ""}" data-section-id="${idAttr}" data-section-type="${typeAttr}">${editorBox(
      "unknown",
      `Unknown section type "${section.type}"`,
    )}</section>`;
  }

  const settings = resolveSettings(
    def.schema,
    def.defaults,
    section.settings ?? {},
  );

  const resolved: ResolvedSection = { ...section, settings };
  let inner: string;
  try {
    inner = def.render(resolved, ctx);
    if (typeof inner !== "string") inner = "";
  } catch (err) {
    console.error(
      `${LOG_PREFIX} Error rendering section "${section.type}" (${section.id})`,
      err,
    );
    if (!editor) return "";
    inner = editorBox("error", `Error rendering section "${def.label}"`);
  }

  const cls = classNames(
    "wb-section",
    `wb-section--${typeClass(section.type)}`,
    section.hidden && "wb-section--hidden",
    safeClassList(settings.cssClass),
  );
  const style = styleAttr(settings);
  return (
    `<section class="${escapeAttr(cls)}" data-section-id="${idAttr}" data-section-type="${typeAttr}"` +
    (style ? ` style="${escapeAttr(style)}"` : "") +
    `>${scopedStyle("data-section-id", section.id, settings.customCss)}${inner}</section>`
  );
}

/** Renders a single section (including its `<section>` wrapper). */
export function renderSection(
  section: SectionNode,
  registry: Registry,
  opts?: RenderOptions,
): string {
  return renderSectionWithContext(section, createContext(registry, opts));
}

/** Renders the whole document inside `<div class="wb-page">`. */
export function renderDocument(
  doc: PageDocument,
  registry: Registry,
  opts?: RenderOptions,
): string {
  const ctx = createContext(registry, { ...opts, index: undefined });
  let html = "";
  let index = 0;
  const order = Array.isArray(doc?.order) ? doc.order : [];

  for (const id of order) {
    const section = doc.sections?.[id];
    if (!section) continue;
    ctx.sectionIndex = index;
    const out = renderSectionWithContext(section, ctx);
    if (out) index++;
    html += out;
  }
  return `<div class="wb-page">${html}</div>`;
}

/** Data requests declared by one section (empty for hidden/unknown sections or on error). */
function validRequests(reqs: unknown): DataRequest[] {
  return Array.isArray(reqs)
    ? reqs.filter(
        (r): r is DataRequest =>
          !!r && typeof r.key === "string" && typeof r.type === "string",
      )
    : [];
}

/**
 * Data requests declared by one section and its blocks (empty for hidden/unknown sections).
 * A section or block whose `data()` throws is logged and contributes nothing.
 */
export function sectionDataRequests(
  input: SectionNode,
  registry: Registry,
  globals: Record<string, unknown> = {},
): DataRequest[] {
  if (!input || input.hidden) return [];
  const def = registry.section(input.type);
  if (!def) return [];
  const section = upgradeSection(input, registry);
  const out: DataRequest[] = [];

  if (typeof def.data === "function") {
    try {
      const settings = resolveSettings(
        def.schema,
        def.defaults,
        section.settings ?? {},
      );
      out.push(...validRequests(def.data({ ...section, settings }, globals)));
    } catch (err) {
      console.error(
        `${LOG_PREFIX} Error collecting data for section "${section.type}" (${section.id})`,
        err,
      );
    }
  }

  for (const block of Array.isArray(section.blocks) ? section.blocks : []) {
    const bdef = registry.block(block?.type);
    if (!bdef || typeof bdef.data !== "function") continue;
    try {
      const settings = resolveSettings(
        bdef.schema,
        bdef.defaults,
        block.settings ?? {},
      );
      out.push(...validRequests(bdef.data({ ...block, settings }, globals)));
    } catch (err) {
      console.error(
        `${LOG_PREFIX} Error collecting data for block "${block.type}" (${block.id})`,
        err,
      );
    }
  }
  return out;
}

/** All data requests of visible sections, de-duplicated by key (first occurrence wins). */
export function collectDataRequests(
  doc: PageDocument,
  registry: Registry,
  globals: Record<string, unknown> = {},
): DataRequest[] {
  const seen = new Set<string>();
  const out: DataRequest[] = [];

  for (const id of doc?.order ?? []) {
    const section = doc.sections?.[id];
    if (!section) continue;

    for (const req of sectionDataRequests(section, registry, globals)) {
      if (seen.has(req.key)) continue;
      seen.add(req.key);
      out.push({ key: req.key, type: req.type, params: req.params ?? {} });
    }
  }
  return out;
}
