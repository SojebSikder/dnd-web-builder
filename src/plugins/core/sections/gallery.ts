import { parseList } from "../../../core/html";
import type { SectionDefinition } from "../../../core/types";
import { ASPECTS, heading, legacy, num, omit, pick, upgradeBlocks, withCommon } from "../shared";

export const gallerySection: SectionDefinition = {
  type: "gallery",
  label: "Gallery",
  icon: "▦",
  category: "Media",
  version: 2,
  allowedBlocks: ["image", "video", "card"],
  presetBlocks: [1, 2, 3].map((i) => ({
    type: "image",
    settings: { src: `https://picsum.photos/seed/wb-g${i}/800/800`, alt: "" },
  })),
  schema: withCommon([
    { key: "heading", label: "Heading", type: "text", default: "Gallery" },
    { key: "columns", label: "Columns", type: "select", default: "3", options: ["2", "3", "4"] },
    { key: "gap", label: "Gap", type: "range", min: 0, max: 48, step: 2, unit: "px", default: 12 },
    {
      key: "aspect",
      label: "Image ratio",
      type: "select",
      default: "1/1",
      help: "Applies to images whose own ratio is “Original”",
      options: [
        { label: "Original", value: "auto" },
        { label: "Square (1:1)", value: "1/1" },
        { label: "Landscape (4:3)", value: "4/3" },
        { label: "Landscape (3:2)", value: "3/2" },
        { label: "Wide (16:9)", value: "16/9" },
        { label: "Portrait (3:4)", value: "3/4" },
      ],
    },
  ]),
  // v1 stored the images as a "URL | alt" list
  upgrade(section) {
    const images = parseList(legacy(section.settings, "images", ""))
      .filter(([url]) => !!url)
      .map(([src, alt]) => ({ type: "image", settings: { src, alt: alt ?? "" } }));
    return {
      ...section,
      settings: omit(section.settings, ["images"]),
      blocks: [...upgradeBlocks(section.id, images), ...section.blocks],
    };
  },
  render(section, ctx) {
    const s = section.settings;
    const cols = pick(s.columns, ["2", "3", "4"] as const, "3");
    const gap = num(s.gap, 0, 48, 12);
    const aspect = pick(s.aspect, ASPECTS, "1/1");
    if (!section.blocks.length && ctx.mode !== "editor") return "";
    return (
      `<div class="wb-container">${heading(s.heading, "h2", "wb-heading wb-section-heading")}` +
      `<div class="wb-gallery${aspect === "auto" ? "" : " wb-gallery--cropped"}" style="--wb-columns: ${cols}; --wb-gap: ${gap}px; --wb-aspect: ${aspect === "auto" ? "auto" : aspect}">` +
      `${ctx.renderBlocks(section)}</div></div>`
    );
  },
};
