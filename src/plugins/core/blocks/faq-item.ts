import { escapeHtml, sanitizeHtml } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { str, withCommon } from "../shared";

/** One collapsible question (FAQ section, or any container). */
export const faqItemBlock: BlockDefinition = {
  type: "faq-item",
  label: "Question",
  icon: "❓",
  category: "Text",
  schema: withCommon([
    { key: "question", label: "Question", type: "text", default: "How long does shipping take?" },
    { key: "answer", label: "Answer", type: "richtext", default: "<p>Orders usually arrive within 3–5 business days.</p>" },
    { key: "open", label: "Open by default", type: "boolean", default: false },
  ]),
  render(block) {
    const s = block.settings;
    const q = str(s.question).trim();
    if (!q) return "";
    const open = s.open === true;
    return (
      `<details class="wb-faq__item"${open ? " open" : ""}><summary class="wb-faq__question">${escapeHtml(q)}</summary>` +
      `<div class="wb-faq__answer wb-richtext">${sanitizeHtml(str(s.answer))}</div></details>`
    );
  },
};
