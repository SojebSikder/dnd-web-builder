import type { SectionDefinition } from "../../../core/types";
import { flow, legacy, omit, str, textToHtml, upgradeBlocks, withCommon } from "../shared";

export const newsletterSection: SectionDefinition = {
  type: "newsletter",
  label: "Newsletter",
  icon: "✉️",
  category: "Forms",
  version: 2,
  allowedBlocks: "*",
  presetBlocks: [
    { type: "heading", settings: { text: "Subscribe to our emails", level: "h2" } },
    { type: "text", settings: { body: "<p>Be the first to know about new collections and exclusive offers.</p>", muted: true } },
    { type: "newsletter-form", settings: {} },
  ],
  schema: withCommon([]),
  upgrade(section) {
    const s = section.settings;
    const heading = str(legacy(s, "heading", "Subscribe to our emails")).trim();
    const text = textToHtml(legacy(s, "text", "Be the first to know about new collections and exclusive offers."));
    return {
      ...section,
      settings: omit(s, ["heading", "text", "placeholder", "buttonLabel"]),
      blocks: [
        ...upgradeBlocks(section.id, [
          heading && { type: "heading", settings: { text: heading, level: "h2" } },
          text && { type: "text", settings: { body: text, muted: true } },
          {
            type: "newsletter-form",
            settings: {
              placeholder: str(legacy(s, "placeholder", "Email address")),
              buttonLabel: str(legacy(s, "buttonLabel", "Subscribe")),
            },
          },
        ]),
        ...section.blocks,
      ],
    };
  },
  render(section, ctx) {
    return `<div class="wb-container wb-newsletter">${flow(ctx, section, "center")}</div>`;
  },
};
