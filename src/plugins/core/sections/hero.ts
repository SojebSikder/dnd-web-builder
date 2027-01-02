import { escapeAttr } from "../../../core/html";
import type { SectionDefinition } from "../../../core/types";
import { flow, img, legacy, mediaPlaceholder, num, omit, pick, str, textToHtml, upgradeBlocks, withCommon } from "../shared";

export const heroSection: SectionDefinition = {
  type: "hero",
  label: "Hero",
  icon: "🌄",
  category: "Banners",
  version: 2,
  allowedBlocks: ["eyebrow", "heading", "text", "button", "spacer", "newsletter-form", "quote", "stat"],
  presetBlocks: [
    { type: "heading", settings: { text: "Welcome to our store", level: "h1" } },
    { type: "text", settings: { body: "<p>Tell your visitors what makes you special.</p>", size: "large", muted: true } },
    { type: "button", settings: { label: "Shop now", link: "/", style: "primary" } },
  ],
  schema: withCommon([
    { key: "image", label: "Background image", type: "image" },
    { key: "imageAlt", label: "Image alt text", type: "text", visibleIf: (s) => !!s.image },
    {
      key: "mobileImage",
      label: "Mobile image",
      type: "image",
      help: "Optional. Shown on phones instead of the background image (use a portrait crop)",
      visibleIf: (s) => !!s.image,
    },
    {
      key: "imagePosition",
      label: "Image focal point",
      type: "select",
      default: "center",
      help: "The part of the image kept in view when it is cropped",
      visibleIf: (s) => !!s.image,
      options: [
        { label: "Center", value: "center" },
        { label: "Top", value: "top" },
        { label: "Bottom", value: "bottom" },
        { label: "Left", value: "left" },
        { label: "Right", value: "right" },
      ],
    },
    {
      key: "mobileLayout",
      label: "Mobile layout",
      type: "select",
      default: "overlay",
      visibleIf: (s) => !!s.image,
      options: [
        { label: "Text over image (image is cropped)", value: "overlay" },
        { label: "Image above text (full image)", value: "stack" },
      ],
    },
    {
      key: "overlayOpacity",
      label: "Overlay opacity",
      type: "range",
      min: 0,
      max: 90,
      step: 5,
      unit: "%",
      default: 40,
      visibleIf: (s) => !!s.image,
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
        { label: "Adapt to image", value: "adapt" },
      ],
      help: "Adapt to image shows the whole image at its own aspect ratio",
    },
    {
      key: "alignment",
      label: "Content alignment",
      type: "select",
      default: "center",
      options: [
        { label: "Left", value: "left" },
        { label: "Center", value: "center" },
        { label: "Right", value: "right" },
      ],
    },
  ]),
  // v1 kept heading / subheading / button in settings
  upgrade(section) {
    const s = section.settings;
    const heading = str(legacy(s, "heading", "Welcome to our store")).trim();
    const sub = str(legacy(s, "subheading", "Tell your visitors what makes you special."));
    const label = str(legacy(s, "buttonLabel", "Shop now")).trim();
    return {
      ...section,
      settings: omit(s, ["heading", "subheading", "buttonLabel", "buttonLink"]),
      blocks: [
        ...upgradeBlocks(section.id, [
          heading && { type: "heading", settings: { text: heading, level: "h1" } },
          textToHtml(sub) && { type: "text", settings: { body: textToHtml(sub), size: "large", muted: true } },
          label && { type: "button", settings: { label, link: str(legacy(s, "buttonLink", "/")), style: "primary" } },
        ]),
        ...section.blocks,
      ],
    };
  },
  render(section, ctx) {
    const s = section.settings;
    const height = pick(s.height, ["small", "medium", "large", "adapt"] as const, "medium");
    const align = pick(s.alignment, ["left", "center", "right"] as const, "center");
    const position = pick(s.imagePosition, ["center", "top", "bottom", "left", "right"] as const, "center");
    const mobileLayout = pick(s.mobileLayout, ["overlay", "stack"] as const, "overlay");
    // the first section of the page is above the fold: load its image eagerly with high priority
    const eager = (ctx.sectionIndex ?? 1) === 0;
    const style = position === "center" ? undefined : `object-position: ${position}`;
    const media = img(s.image, s.imageAlt, { className: "wb-hero__media wb-hero__media--desktop", eager, sizes: "100vw", style });
    // a separate phone image: toggled by a container query (so the editor's mobile preview shows it too)
    const mobile = media ? img(s.mobileImage, s.imageAlt, { className: "wb-hero__media wb-hero__media--mobile", sizes: "100vw", style }) : "";
    const opacity = num(s.overlayOpacity, 0, 90, 40) / 100;
    const hasMedia = !!media;
    const cls = [
      "wb-hero",
      `wb-hero--${height}`,
      `wb-hero--align-${align}`,
      hasMedia ? "wb-hero--has-media" : "",
      mobile ? "wb-hero--has-mobile-media" : "",
      hasMedia && mobileLayout === "stack" ? "wb-hero--mobile-stack" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return (
      `<div class="${cls}">` +
      (media ? media + mobile : mediaPlaceholder(ctx, "Add a background image", "wb-hero__placeholder")) +
      (hasMedia ? `<div class="wb-hero__overlay" style="opacity: ${escapeAttr(opacity)}"></div>` : "") +
      `<div class="wb-container wb-hero__content">${flow(ctx, section, align)}</div></div>`
    );
  },
};
