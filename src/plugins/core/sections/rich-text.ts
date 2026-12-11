import type { SectionDefinition } from "../../../core/types";
import { flow, legacy, omit, str, upgradeBlocks, withCommon } from "../shared";

export const richTextSection: SectionDefinition = {
  type: "rich-text",
  label: "Rich text",
  icon: "¶",
  category: "Text",
  version: 2,
  allowedBlocks: "*",
  presetBlocks: [
    { type: "heading", settings: { text: "Talk about your brand", level: "h2" } },
    {
      type: "text",
      settings: {
        body: "<p>Share information about your brand with your customers. Describe a product, make announcements, or welcome customers to your store.</p>",
      },
    },
  ],
  schema: withCommon([]),
  upgrade(section) {
    const s = section.settings;
    const heading = str(legacy(s, "heading", "Talk about your brand")).trim();
    const body = str(
      legacy(
        s,
        "body",
        "<p>Share information about your brand with your customers. Describe a product, make announcements, or welcome customers to your store.</p>",
      ),
    );
    return {
      ...section,
      settings: omit(s, ["heading", "body"]),
      blocks: [
        ...upgradeBlocks(section.id, [
          heading && { type: "heading", settings: { text: heading, level: "h2" } },
          body.trim() && { type: "text", settings: { body } },
        ]),
        ...section.blocks,
      ],
    };
  },
  render(section, ctx) {
    return `<div class="wb-container wb-rich-text">${flow(ctx, section)}</div>`;
  },
};
