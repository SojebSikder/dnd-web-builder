import type { Registry } from "./registry";
import type { PageDocument, SectionNode } from "./types";

/** Version a definition is at (`version` absent or invalid = 1). */
export function definitionVersion(version: unknown): number {
  return typeof version === "number" && Number.isInteger(version) && version > 1 ? version : 1;
}

/**
 * Brings a section node up to its definition's `version` via `upgrade()`. Returns the SAME node
 * when nothing needs to change (unknown type, already current, no `upgrade`, or `upgrade` threw).
 * Pure and deterministic, so it is safe to run on every render.
 */
export function upgradeSection(section: SectionNode, registry: Registry): SectionNode {
  if (!section || typeof section !== "object") return section;
  const def = registry.section(section.type);
  if (!def) return section;
  const target = definitionVersion(def.version);
  const from = definitionVersion(section.version);
  if (from >= target || typeof def.upgrade !== "function") return section;
  try {
    const next = def.upgrade(
      {
        ...section,
        settings: { ...(section.settings ?? {}) },
        blocks: Array.isArray(section.blocks) ? [...section.blocks] : [],
      },
      from,
    );
    if (!next || typeof next !== "object") return section;
    return {
      ...next,
      id: section.id,
      type: section.type,
      settings: next.settings ?? {},
      blocks: Array.isArray(next.blocks) ? next.blocks : [],
      version: target,
    };
  } catch (err) {
    console.error(`[dnd-web-builder] Error upgrading section "${section.type}" (${section.id})`, err);
    return section;
  }
}

/**
 * Upgrades every section of a document (see `upgradeSection`). Returns the SAME document when no
 * section changed; otherwise a new document sharing all untouched sections.
 */
export function upgradeDocument(doc: PageDocument, registry: Registry): PageDocument {
  if (!doc || typeof doc !== "object" || !doc.sections) return doc;
  let sections: PageDocument["sections"] | null = null;
  for (const [id, section] of Object.entries(doc.sections)) {
    const next = upgradeSection(section, registry);
    if (next === section) continue;
    sections ??= { ...doc.sections };
    sections[id] = next;
  }
  return sections ? { ...doc, sections } : doc;
}
