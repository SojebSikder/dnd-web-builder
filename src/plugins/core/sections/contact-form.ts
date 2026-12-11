import type { SectionDefinition } from "../../../core/types";
import { flow, legacy, omit, str, textToHtml, upgradeBlocks, withCommon } from "../shared";

export const contactFormSection: SectionDefinition = {
  type: "contact-form",
  label: "Contact form",
  icon: "📨",
  category: "Forms",
  version: 2,
  allowedBlocks: "*",
  presetBlocks: [
    { type: "heading", settings: { text: "Contact us", level: "h2" } },
    { type: "contact-form", settings: {} },
  ],
  schema: withCommon([]),
  upgrade(section) {
    const s = section.settings;
    const heading = str(legacy(s, "heading", "Contact us")).trim();
    const text = textToHtml(legacy(s, "text", ""));
    return {
      ...section,
      settings: omit(s, ["heading", "text", "buttonLabel"]),
      blocks: [
        ...upgradeBlocks(section.id, [
          heading && { type: "heading", settings: { text: heading, level: "h2" } },
          text && { type: "text", settings: { body: text, muted: true } },
          { type: "contact-form", settings: { buttonLabel: str(legacy(s, "buttonLabel", "Send message")) } },
        ]),
        ...section.blocks,
      ],
    };
  },
  render(section, ctx) {
    return `<div class="wb-container wb-contact-form">${flow(ctx, section)}</div>`;
  },
};
