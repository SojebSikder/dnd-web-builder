import { escapeHtml } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { img, num, paragraph, str, withCommon } from "../shared";

const STAR =
  '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9L12 2.5Z"/></svg>';

/** A quote / testimonial with optional star rating, avatar and author detail. */
export const quoteBlock: BlockDefinition = {
  type: "quote",
  label: "Quote",
  icon: "❝",
  category: "Text",
  schema: withCommon([
    { key: "text", label: "Quote", type: "textarea", default: "This is the best purchase I have made all year." },
    { key: "author", label: "Author", type: "text", default: "Happy customer" },
    { key: "detail", label: "Author detail", type: "text", default: "", placeholder: "Verified buyer" },
    { key: "avatar", label: "Avatar", type: "image" },
    { key: "rating", label: "Star rating", type: "range", min: 0, max: 5, step: 1, default: 0, help: "0 hides the stars" },
    {
      key: "variant",
      label: "Style",
      type: "select",
      default: "plain",
      options: [
        { label: "Plain", value: "plain" },
        { label: "Card", value: "card" },
      ],
    },
  ]),
  render(block) {
    const s = block.settings;
    const author = str(s.author).trim();
    const detail = str(s.detail).trim();
    const rating = Math.round(num(s.rating, 0, 5, 0));
    const avatar = img(s.avatar, author, { className: "wb-quote__avatar" });
    const variant = s.variant === "card" ? "card" : "plain";
    const stars = rating
      ? `<div class="wb-quote__stars" role="img" aria-label="${rating} out of 5 stars">${STAR.repeat(rating)}</div>`
      : "";
    const footer =
      author || avatar
        ? `<footer class="wb-quote__footer">${avatar}<div>` +
          (author ? `<cite class="wb-quote__author">${escapeHtml(author)}</cite>` : "") +
          (detail ? `<span class="wb-quote__detail">${escapeHtml(detail)}</span>` : "") +
          `</div></footer>`
        : "";
    return `<blockquote class="wb-quote wb-quote--${variant}">${stars}${paragraph(s.text, "wb-quote__text")}${footer}</blockquote>`;
  },
};
