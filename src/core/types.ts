import type { Registry } from "./registry";

/** Arbitrary, JSON-serialisable settings of a section or block. */
export type Settings = Record<string, unknown>;

export interface BlockNode {
  id: string;
  type: string;
  settings: Settings;
}

export interface SectionNode {
  id: string;
  type: string;
  settings: Settings;
  blocks: BlockNode[];
  hidden?: boolean;
  /**
   * Version of the section definition this node was written for (absent = 1). When a definition
   * bumps its `version`, older nodes are passed through `upgrade()` before rendering / editing.
   */
  version?: number;
}

export interface PageDocument {
  version: 2;
  order: string[];
  sections: Record<string, SectionNode>;
}

export type FieldType =
  | "text"
  | "textarea"
  | "richtext"
  | "number"
  | "range"
  | "boolean"
  | "select"
  | "color"
  | "image"
  | "url"
  | "product"
  | "collection"
  | "category"
  | "blog"
  | "metafield"
  | "list";

export interface FieldOption {
  label: string;
  value: string;
}

export type FieldGroup = "content" | "style" | "advanced";

export interface FieldSchema {
  key: string;
  label: string;
  type: FieldType;
  /** default "content"; the editor renders collapsible groups */
  group?: FieldGroup;
  default?: unknown;
  placeholder?: string;
  help?: string;
  /** select */
  options?: (FieldOption | string)[];
  /** number / range */
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  /** list: lines are "Label | /path" links; the editor offers the host's link picker to add one */
  links?: boolean;
  visibleIf?: (settings: Settings) => boolean;
}

export interface DataRequest {
  key: string;
  type: string;
  params: Record<string, unknown>;
}

export type RenderMode = "editor" | "live";

export interface RenderContext {
  mode: RenderMode;
  /** resolved data, keyed by DataRequest.key */
  data: Record<string, unknown>;
  /** host globals, e.g. { store, product, collection, formatMoney } */
  globals: Record<string, unknown>;
  registry: Registry;
  /**
   * Render the blocks of a section (handles wrappers + data attributes). `scope` is merged into
   * `globals` for those blocks only, e.g. the product a "featured product" section shows.
   */
  renderBlocks(section: SectionNode, scope?: Record<string, unknown>): string;
  /**
   * Index of the section currently being rendered within the document's visible order
   * (set by `renderDocument`, or `RenderOptions.index` for `renderSection`).
   */
  sectionIndex?: number;
}

interface BaseDefinition {
  /** unique, kebab-case */
  type: string;
  label: string;
  /** single emoji or short text */
  icon?: string;
  /** chooser grouping, e.g. "Layout", "Text", "Commerce" */
  category?: string;
  schema: FieldSchema[];
  defaults?: Settings;
}

export type ResolvedBlock = BlockNode & { settings: Settings };
export type ResolvedSection = SectionNode & { settings: Settings };

export interface BlockDefinition extends BaseDefinition {
  render(block: ResolvedBlock, ctx: RenderContext): string;
  /** declare remote data this block needs (merged into its section's requests) */
  data?(
    block: ResolvedBlock,
    globals: Record<string, unknown>,
  ): DataRequest[];
}

export interface SectionDefinition extends BaseDefinition {
  /**
   * default "none". List entries ending in `*` are prefix patterns: `"promo:*"` accepts every block
   * whose type starts with `promo:` (e.g. block types registered at runtime).
   */
  allowedBlocks?: string[] | "*" | "none";
  maxBlocks?: number;
  /** added when inserted from the chooser */
  presetBlocks?: { type: string; settings?: Settings }[];
  /**
   * Schema version (default 1). Bump it when settings move into blocks (or change shape) and
   * provide `upgrade` to convert older nodes; new nodes are stamped with this version.
   */
  version?: number;
  /**
   * Converts a node written for an older `version` (`from`) to the current shape. Must be pure
   * and deterministic (it also runs during SSR); derive new block ids from the section id.
   */
  upgrade?(section: SectionNode, from: number): SectionNode;
  /** Restrict where the section can be used, e.g. ["product"]. Default: all templates. */
  templates?: string[];
  render(section: ResolvedSection, ctx: RenderContext): string;
  /** declare remote data this section needs; resolved by the host before rendering */
  data?(
    section: ResolvedSection,
    globals: Record<string, unknown>,
  ): DataRequest[];
}

export interface Plugin {
  name: string;
  sections?: SectionDefinition[];
  blocks?: BlockDefinition[];
}

export interface RenderOptions {
  /** default "live" */
  mode?: RenderMode;
  data?: Record<string, unknown>;
  globals?: Record<string, unknown>;
  /** Position of the section in the page (only used by `renderSection`). */
  index?: number;
}
