import { escapeAttr, escapeHtml } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { str, withCommon } from "../shared";

/** Email signup form (`data-wb-form="newsletter"`); the host handles submission. */
export const newsletterFormBlock: BlockDefinition = {
  type: "newsletter-form",
  label: "Newsletter form",
  icon: "✉️",
  category: "Forms",
  schema: withCommon([
    { key: "placeholder", label: "Input placeholder", type: "text", default: "Email address" },
    { key: "buttonLabel", label: "Button label", type: "text", default: "Subscribe" },
  ]),
  render(block) {
    const s = block.settings;
    const inputId = escapeAttr(`wb-nl-${block.id}`);
    return (
      `<form class="wb-form wb-form--inline" data-wb-form="newsletter" method="post">` +
      `<label class="wb-visually-hidden" for="${inputId}">${escapeHtml(str(s.placeholder) || "Email")}</label>` +
      `<input class="wb-input" id="${inputId}" type="email" name="email" required autocomplete="email" placeholder="${escapeAttr(str(s.placeholder))}">` +
      `<button class="wb-button wb-button--primary" type="submit">${escapeHtml(str(s.buttonLabel) || "Subscribe")}</button>` +
      `</form>`
    );
  },
};
