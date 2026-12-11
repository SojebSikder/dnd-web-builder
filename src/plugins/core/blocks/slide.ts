import { escapeAttr, escapeHtml } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { button, heading, img, mediaPlaceholder, num, paragraph, pick, str, withCommon } from "../shared";

/** A full-bleed image banner with text and a button — one slide of a slideshow. */
export const slideBlock: BlockDefinition = {
  type: "slide",
  label: "Slide",
  icon: "🎞️",
  category: "Media",
  schema: withCommon([
    { key: "image", label: "Image", type: "image" },
    { key: "imageAlt", label: "Image alt text", type: "text", visibleIf: (s) => !!s.image },
    { key: "overlayOpacity", label: "Overlay opacity", type: "range", min: 0, max: 90, step: 5, unit: "%", default: 35 },
    { key: "eyebrow", label: "Eyebrow", type: "text", default: "" },
    { key: "heading", label: "Heading", type: "text", default: "Slide heading" },
    { key: "text", label: "Text", type: "textarea", default: "Tell your story in a sentence or two." },
    { key: "buttonLabel", label: "Button label", type: "text", default: "Shop now" },
    { key: "buttonLink", label: "Button link", type: "url", default: "/" },
    {
      key: "buttonStyle",
      label: "Button style",
      type: "select",
      default: "primary",
      options: [
        { label: "Primary", value: "primary" },
        { label: "Secondary", value: "secondary" },
        { label: "Link", value: "link" },
      ],
    },
    { key: "secondButtonLabel", label: "Second button label", type: "text", default: "" },
    { key: "secondButtonLink", label: "Second button link", type: "url", visibleIf: (s) => !!str(s.secondButtonLabel).trim() },
    {
      key: "alignment",
      label: "Content position",
      type: "select",
      default: "center",
      options: [
        { label: "Left", value: "left" },
        { label: "Center", value: "center" },
        { label: "Right", value: "right" },
      ],
    },
    {
      key: "height",
      label: "Height",
      type: "select",
      default: "medium",
      options: [
        { label: "Small", value: "small" },
        { label: "Medium", value: "medium" },
        { label: "Large", value: "large" },
      ],
    },
  ]),
  render(block, ctx) {
    const s = block.settings;
    const align = pick(s.alignment, ["left", "center", "right"] as const, "center");
    const height = pick(s.height, ["small", "medium", "large"] as const, "medium");
    // the first section's slides are above the fold
    const eager = (ctx.sectionIndex ?? 1) === 0;
    const media = img(s.image, s.imageAlt, { className: "wb-slide__media", eager, sizes: "100vw" });
    const opacity = num(s.overlayOpacity, 0, 90, 35) / 100;
    const eyebrow = str(s.eyebrow).trim();
    const buttons =
      button(s.buttonLabel, s.buttonLink, pick(s.buttonStyle, ["primary", "secondary", "link"] as const, "primary")) +
      button(s.secondButtonLabel, s.secondButtonLink, "secondary");
    return (
      `<div class="wb-slide wb-slide--${height} wb-slide--align-${align}${media ? " wb-slide--has-media" : ""}">` +
      (media || mediaPlaceholder(ctx, "Add a slide image", "wb-slide__placeholder")) +
      (media ? `<div class="wb-slide__overlay" style="opacity: ${escapeAttr(opacity)}"></div>` : "") +
      `<div class="wb-slide__content">` +
      (eyebrow ? `<p class="wb-eyebrow">${escapeHtml(eyebrow)}</p>` : "") +
      heading(s.heading, "h2", "wb-slide__heading") +
      paragraph(s.text, "wb-slide__text") +
      (buttons ? `<div class="wb-actions">${buttons}</div>` : "") +
      `</div></div>`
    );
  },
};
