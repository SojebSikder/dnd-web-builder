import type { SectionDefinition } from "../../../core/types";
import { flow, img, legacy, mediaPlaceholder, omit, pick, str, upgradeBlocks, withCommon } from "../shared";

const DEFAULT_BODY = "<p>Pair text with an image to focus on your chosen product, collection, or story.</p>";

export const imageWithTextSection: SectionDefinition = {
  type: "image-with-text",
  label: "Image with text",
  icon: "🖼️",
  category: "Media",
  version: 2,
  allowedBlocks: "*",
  presetBlocks: [
    { type: "heading", settings: { text: "Image with text", level: "h2" } },
    { type: "text", settings: { body: DEFAULT_BODY } },
    { type: "button", settings: { label: "Learn more", link: "/", style: "primary" } },
  ],
  schema: withCommon([
    { key: "image", label: "Image", type: "image" },
    { key: "imageAlt", label: "Image alt text", type: "text" },
    {
      key: "imagePosition",
      label: "Image position",
      type: "select",
      default: "left",
      options: [
        { label: "Left", value: "left" },
        { label: "Right", value: "right" },
      ],
    },
    {
      key: "verticalAlign",
      label: "Content vertical position",
      type: "select",
      default: "center",
      options: [
        { label: "Top", value: "top" },
        { label: "Middle", value: "center" },
        { label: "Bottom", value: "bottom" },
      ],
    },
  ]),
  upgrade(section) {
    const s = section.settings;
    const heading = str(legacy(s, "heading", "Image with text")).trim();
    const body = str(legacy(s, "body", DEFAULT_BODY));
    const label = str(legacy(s, "buttonLabel", "")).trim();
    return {
      ...section,
      settings: omit(s, ["heading", "body", "buttonLabel", "buttonLink"]),
      blocks: [
        ...upgradeBlocks(section.id, [
          heading && { type: "heading", settings: { text: heading, level: "h2" } },
          body.trim() && { type: "text", settings: { body } },
          label && { type: "button", settings: { label, link: str(s.buttonLink), style: "primary" } },
        ]),
        ...section.blocks,
      ],
    };
  },
  render(section, ctx) {
    const s = section.settings;
    const pos = pick(s.imagePosition, ["left", "right"] as const, "left");
    const valign = pick(s.verticalAlign, ["top", "center", "bottom"] as const, "center");
    const media = img(s.image, s.imageAlt, { className: "wb-image-with-text__img" }) || mediaPlaceholder(ctx);
    return (
      `<div class="wb-container"><div class="wb-image-with-text wb-image-with-text--image-${pos} wb-image-with-text--${valign}">` +
      `<div class="wb-image-with-text__media">${media}</div>` +
      `<div class="wb-image-with-text__content">${flow(ctx, section)}</div>` +
      `</div></div>`
    );
  },
};
