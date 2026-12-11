import { escapeAttr, escapeHtml, safeUrl } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { img, num, str, withCommon } from "../shared";

/** A brand / press logo; the name is shown as text when there is no image. */
export const logoBlock: BlockDefinition = {
  type: "logo",
  label: "Logo",
  icon: "🏢",
  category: "Media",
  schema: withCommon([
    { key: "image", label: "Logo image", type: "image" },
    { key: "name", label: "Name", type: "text", default: "Brand", help: "Alt text, or shown as text without an image" },
    { key: "link", label: "Link", type: "url" },
    { key: "height", label: "Logo height", type: "range", min: 16, max: 120, step: 4, unit: "px", default: 40 },
  ]),
  render(block) {
    const s = block.settings;
    const name = str(s.name).trim();
    const image = img(s.image, name, { className: "wb-logo__img", style: `height: ${num(s.height, 16, 120, 40)}px` });
    const inner = image || (name ? `<span class="wb-logo__text">${escapeHtml(name)}</span>` : "");
    if (!inner) return "";
    const link = str(s.link).trim() ? safeUrl(s.link, "") : "";
    return `<div class="wb-logo">${link && link !== "#" ? `<a href="${escapeAttr(link)}">${inner}</a>` : inner}</div>`;
  },
};
