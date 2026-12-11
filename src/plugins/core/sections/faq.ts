import { parseList } from "../../../core/html";
import type { SectionDefinition } from "../../../core/types";
import { heading, legacy, omit, textToHtml, upgradeBlocks, withCommon } from "../shared";

const LEGACY_ITEMS =
  "How long does shipping take? | Orders usually arrive within 3–5 business days.\nCan I return an item? | Yes, within 30 days of delivery.\nDo you ship internationally? | We ship to most countries worldwide.";

export const faqSection: SectionDefinition = {
  type: "faq",
  label: "FAQ",
  icon: "❓",
  category: "Text",
  version: 2,
  allowedBlocks: ["faq-item", "heading", "text", "button"],
  presetBlocks: [
    {
      type: "faq-item",
      settings: { question: "How long does shipping take?", answer: "<p>Orders usually arrive within 3–5 business days.</p>" },
    },
    { type: "faq-item", settings: { question: "Can I return an item?", answer: "<p>Yes, within 30 days of delivery.</p>" } },
    {
      type: "faq-item",
      settings: { question: "Do you ship internationally?", answer: "<p>We ship to most countries worldwide.</p>" },
    },
  ],
  schema: withCommon([{ key: "heading", label: "Heading", type: "text", default: "Frequently asked questions" }]),
  // v1 stored the questions as a "Question | Answer" list
  upgrade(section) {
    const items = parseList(legacy(section.settings, "items", LEGACY_ITEMS))
      .filter(([q]) => !!q)
      .map(([q, ...rest]) => ({ type: "faq-item", settings: { question: q, answer: textToHtml(rest.join(" | ")) } }));
    return {
      ...section,
      settings: omit(section.settings, ["items"]),
      blocks: [...upgradeBlocks(section.id, items), ...section.blocks],
    };
  },
  render(section, ctx) {
    const s = section.settings;
    return `<div class="wb-container wb-faq">${heading(s.heading, "h2", "wb-heading wb-section-heading")}${ctx.renderBlocks(section)}</div>`;
  },
};
