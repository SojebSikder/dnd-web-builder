import { escapeAttr, escapeHtml } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { str, withCommon } from "../shared";

/** Contact form (`data-wb-form="contact"`); the host handles submission. */
export const contactFormBlock: BlockDefinition = {
  type: "contact-form",
  label: "Contact form",
  icon: "📨",
  category: "Forms",
  schema: withCommon([
    { key: "showPhone", label: "Ask for a phone number", type: "boolean", default: false },
    { key: "buttonLabel", label: "Button label", type: "text", default: "Send message" },
  ]),
  render(block) {
    const s = block.settings;
    const id = (name: string) => escapeAttr(`wb-cf-${block.id}-${name}`);
    const field = (name: string, label: string, control: string) =>
      `<div class="wb-field"><label class="wb-label" for="${id(name)}">${escapeHtml(label)}</label>${control}</div>`;
    return (
      `<form class="wb-form" data-wb-form="contact" method="post">` +
      `<div class="wb-form__row">` +
      field("name", "Name", `<input class="wb-input" id="${id("name")}" name="name" type="text" autocomplete="name">`) +
      field("email", "Email", `<input class="wb-input" id="${id("email")}" name="email" type="email" required autocomplete="email">`) +
      `</div>` +
      (s.showPhone === true
        ? field("phone", "Phone", `<input class="wb-input" id="${id("phone")}" name="phone" type="tel" autocomplete="tel">`)
        : "") +
      field(
        "message",
        "Message",
        `<textarea class="wb-input wb-textarea" id="${id("message")}" name="message" rows="5" required></textarea>`,
      ) +
      `<div class="wb-actions"><button class="wb-button wb-button--primary" type="submit">${escapeHtml(
        str(s.buttonLabel) || "Send",
      )}</button></div>` +
      `</form>`
    );
  },
};
