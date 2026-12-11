import { escapeHtml } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { str, withCommon } from "../shared";

/** Small uppercase label shown above a heading ("New season", "Limited time"…). */
export const eyebrowBlock: BlockDefinition = {
  type: "eyebrow",
  label: "Eyebrow",
  icon: "🏷️",
  category: "Text",
  schema: withCommon([{ key: "text", label: "Text", type: "text", default: "New collection" }]),
  render(block) {
    const t = str(block.settings.text).trim();
    return t ? `<p class="wb-eyebrow">${escapeHtml(t)}</p>` : "";
  },
};
