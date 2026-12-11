import type { BlockDefinition } from "../../../core/types";
import { pick, richText, withCommon } from "../shared";

export const textBlock: BlockDefinition = {
  type: "text",
  label: "Text",
  icon: "¶",
  category: "Text",
  schema: withCommon([
    { key: "body", label: "Text", type: "richtext", default: "<p>Write something great.</p>" },
    {
      key: "size",
      label: "Size",
      type: "select",
      default: "normal",
      options: [
        { label: "Small", value: "small" },
        { label: "Normal", value: "normal" },
        { label: "Large", value: "large" },
      ],
    },
    { key: "muted", label: "Muted color", type: "boolean", default: false },
  ]),
  render(block) {
    const s = block.settings;
    const size = pick(s.size, ["small", "normal", "large"] as const, "normal");
    const cls = ["wb-richtext", size !== "normal" ? `wb-richtext--${size}` : "", s.muted === true ? "wb-richtext--muted" : ""];
    return richText(s.body, cls.filter(Boolean).join(" "));
  },
};
