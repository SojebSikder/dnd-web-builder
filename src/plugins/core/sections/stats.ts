import type { SectionDefinition } from "../../../core/types";
import { heading, num, pick, withCommon } from "../shared";

/** A row of key numbers ("10k+ customers"); each Stat is a block. */
export const statsSection: SectionDefinition = {
  type: "stats",
  label: "Stats",
  icon: "📊",
  category: "Text",
  allowedBlocks: ["stat", "icon-text", "text", "heading"],
  presetBlocks: [
    { type: "stat", settings: { value: "10k+", label: "Happy customers" } },
    { type: "stat", settings: { value: "4.9★", label: "Average rating" } },
    { type: "stat", settings: { value: "30", label: "Day free returns" } },
    { type: "stat", settings: { value: "100%", label: "Plastic-free shipping" } },
  ],
  defaults: { textAlign: "center" },
  schema: withCommon([
    { key: "heading", label: "Heading", type: "text", default: "" },
    { key: "columns", label: "Columns", type: "select", default: "4", options: ["2", "3", "4"] },
    { key: "gap", label: "Gap", type: "range", min: 0, max: 96, step: 4, unit: "px", default: 24 },
  ]),
  render(section, ctx) {
    const s = section.settings;
    const cols = pick(s.columns, ["2", "3", "4"] as const, "4");
    return (
      `<div class="wb-container">${heading(s.heading, "h2", "wb-heading wb-section-heading")}` +
      `<div class="wb-columns wb-stats" style="--wb-columns: ${cols}; --wb-gap: ${num(s.gap, 0, 96, 24)}px">` +
      ctx.renderBlocks(section) +
      `</div></div>`
    );
  },
};
