import { escapeHtml } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { paragraph, str, withCommon } from "../shared";

/** A big number with a caption ("10k+ happy customers"). */
export const statBlock: BlockDefinition = {
  type: "stat",
  label: "Stat",
  icon: "#",
  category: "Text",
  schema: withCommon([
    { key: "value", label: "Value", type: "text", default: "10k+" },
    { key: "label", label: "Label", type: "text", default: "Happy customers" },
    { key: "text", label: "Description", type: "textarea", default: "" },
  ]),
  render(block) {
    const s = block.settings;
    const value = str(s.value).trim();
    const label = str(s.label).trim();
    if (!value && !label) return "";
    return (
      `<div class="wb-stat">` +
      (value ? `<p class="wb-stat__value">${escapeHtml(value)}</p>` : "") +
      (label ? `<p class="wb-stat__label">${escapeHtml(label)}</p>` : "") +
      paragraph(s.text, "wb-text wb-stat__text") +
      `</div>`
    );
  },
};
