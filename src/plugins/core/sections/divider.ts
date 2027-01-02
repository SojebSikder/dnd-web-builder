import { cssColor } from "../../../core/fields";
import { escapeAttr } from "../../../core/html";
import type { SectionDefinition } from "../../../core/types";
import { flow, num, pick, withCommon } from "../shared";

/**
 * A horizontal rule. Blocks (eyebrow, heading, text, button…) sit on the line as a label, like
 * "— OR —"; without blocks it is a plain line.
 */
export const dividerSection: SectionDefinition = {
  type: "divider",
  label: "Divider",
  icon: "—",
  category: "Layout",
  allowedBlocks: ["eyebrow", "heading", "text", "button", "icon-text", "stat"],
  schema: withCommon([
    { key: "lineStyle", label: "Line style", type: "select", default: "solid", options: ["solid", "dashed", "dotted", "double"] },
    { key: "thickness", label: "Thickness", type: "range", min: 1, max: 8, step: 1, unit: "px", default: 1 },
    { key: "lineColor", label: "Line color", type: "color", help: "Defaults to the border color" },
    { key: "width", label: "Line width", type: "range", min: 10, max: 100, step: 5, unit: "%", default: 100 },
    {
      key: "labelPosition",
      label: "Label position",
      type: "select",
      default: "center",
      help: "Where the blocks sit on the line",
      options: [
        { label: "Left", value: "left" },
        { label: "Center", value: "center" },
        { label: "Right", value: "right" },
      ],
    },
    { key: "labelGap", label: "Space around the label", type: "range", min: 0, max: 64, step: 4, unit: "px", default: 16 },
  ]),
  render(section, ctx) {
    const s = section.settings;
    const style = pick(s.lineStyle, ["solid", "dashed", "dotted", "double"] as const, "solid");
    const t = num(s.thickness, 1, 8, 1);
    const color = cssColor(s.lineColor);
    const width = num(s.width, 10, 100, 100);
    const pos = pick(s.labelPosition, ["left", "center", "right"] as const, "center");
    const vars =
      `--wb-divider-style: ${style}; --wb-divider-width: ${style === "double" ? Math.max(3, t) : t}px; ` +
      `--wb-divider-size: ${width}%; --wb-divider-gap: ${num(s.labelGap, 0, 64, 16)}px` +
      (color ? `; --wb-divider-color: ${color}` : "");
    const hasLabel = section.blocks.length > 0 || ctx.mode === "editor";
    const align = pos === "center" ? "center" : pos === "right" ? "right" : "left";
    return (
      `<div class="wb-container"><div class="wb-divider-row wb-divider-row--${pos}${hasLabel ? "" : " wb-divider-row--plain"}" style="${escapeAttr(vars)}">` +
      `<hr class="wb-divider">` +
      (hasLabel ? `<div class="wb-divider__label">${flow(ctx, section, align)}</div><hr class="wb-divider">` : "") +
      `</div></div>`
    );
  },
};
