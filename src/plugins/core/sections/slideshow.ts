import type { SectionDefinition } from "../../../core/types";
import { carouselFields, carouselMarkup, carouselOptions, withCommon } from "../shared";

const IMG = (seed: string) => `https://picsum.photos/seed/${seed}/1600/900`;

/** Full-width banner slideshow: each block (usually a Slide) is one slide. */
export const slideshowSection: SectionDefinition = {
  type: "slideshow",
  label: "Slideshow",
  icon: "🎞️",
  category: "Banners",
  allowedBlocks: ["slide", "image", "video", "quote", "card"],
  presetBlocks: [
    {
      type: "slide",
      settings: {
        image: IMG("wb-s1"),
        eyebrow: "New season",
        heading: "The spring collection",
        text: "Light layers and fresh colours for longer days.",
        buttonLabel: "Shop the collection",
        buttonLink: "/collections/all",
        height: "large",
      },
    },
    {
      type: "slide",
      settings: {
        image: IMG("wb-s2"),
        heading: "Free shipping over $50",
        text: "On every order, every day.",
        buttonLabel: "Start shopping",
        buttonLink: "/products",
        alignment: "left",
        height: "large",
      },
    },
  ],
  schema: withCommon([
    { key: "fullWidth", label: "Full width", type: "boolean", default: true },
    ...carouselFields
      .filter((f) => f.key !== "perView" && f.key !== "gap")
      .map((f) => (f.key === "loop" ? { ...f, default: true } : f)),
  ]),
  render(section, ctx) {
    const s = section.settings;
    const html = carouselMarkup(ctx, {
      ...carouselOptions(s),
      perView: 1,
      gap: 0,
      controls: "inside",
      className: "wb-slideshow",
      track: ctx.renderBlocks(section),
      label: "Slideshow",
    });
    return s.fullWidth === false ? `<div class="wb-container">${html}</div>` : html;
  },
};
