import type { SectionDefinition } from "../../../core/types";
import { carouselFields, carouselMarkup, carouselOptions, heading, str, withCommon } from "../shared";

const IMG = (seed: string) => `https://picsum.photos/seed/${seed}/800/600`;

/** A horizontal, swipeable carousel: every block is one slide (cards, images, quotes, products…). */
export const carouselSection: SectionDefinition = {
  type: "carousel",
  label: "Carousel",
  icon: "🎠",
  category: "Media",
  allowedBlocks: "*",
  presetBlocks: [
    { type: "card", settings: { image: IMG("wb-c1"), title: "Crafted to last", text: "Materials chosen for years of use." } },
    { type: "card", settings: { image: IMG("wb-c2"), title: "Designed in-house", text: "Every detail considered." } },
    { type: "card", settings: { image: IMG("wb-c3"), title: "Shipped with care", text: "Plastic-free packaging." } },
    { type: "card", settings: { image: IMG("wb-c4"), title: "Loved by customers", text: "Thousands of five-star reviews." } },
  ],
  schema: withCommon([
    { key: "heading", label: "Heading", type: "text", default: "Featured" },
    ...carouselFields.map((f) => (f.key === "perView" ? { ...f, default: 3 } : f)),
  ]),
  render(section, ctx) {
    const s = section.settings;
    return (
      `<div class="wb-container">${heading(s.heading, "h2", "wb-heading wb-section-heading")}` +
      carouselMarkup(ctx, {
        ...carouselOptions(s),
        track: ctx.renderBlocks(section),
        label: str(s.heading).trim() || "Carousel",
      }) +
      `</div>`
    );
  },
};
