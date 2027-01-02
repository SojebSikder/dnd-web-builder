import { escapeAttr } from "../../../core/html";
import type { SectionDefinition } from "../../../core/types";
import { flow, num, pick, withCommon } from "../shared";

/** Vertical space; optional blocks sit inside it (e.g. a small note between sections). */
export const spacerSection: SectionDefinition = {
  type: "spacer",
  label: "Spacer",
  icon: "↕",
  category: "Layout",
  allowedBlocks: "*",
  schema: withCommon([
    { key: "height", label: "Height", type: "range", min: 0, max: 320, step: 4, unit: "px", default: 48 },
    {
      key: "mobileHeight",
      label: "Height on phones",
      type: "range",
      min: 0,
      max: 320,
      step: 4,
      unit: "px",
      help: "Leave at the same value as Height to keep it",
    },
    {
      key: "contentAlign",
      label: "Content position",
      type: "select",
      default: "center",
      help: "Where blocks sit inside the space",
      options: [
        { label: "Top", value: "start" },
        { label: "Middle", value: "center" },
        { label: "Bottom", value: "end" },
      ],
    },
  ]),
  render(section, ctx) {
    const s = section.settings;
    const h = num(s.height, 0, 320, 48);
    const mh = num(s.mobileHeight, 0, 320, h);
    const style = `--wb-spacer-h: ${h}px; --wb-spacer-h-sm: ${mh}px`;
    if (!section.blocks.length && ctx.mode !== "editor") {
      return `<div class="wb-spacer" style="${escapeAttr(style)}" aria-hidden="true"></div>`;
    }
    const align = pick(s.contentAlign, ["start", "center", "end"] as const, "center");
    return `<div class="wb-spacer wb-spacer--content wb-spacer--${align}" style="${escapeAttr(style)}"><div class="wb-container">${flow(ctx, section)}</div></div>`;
  },
};
