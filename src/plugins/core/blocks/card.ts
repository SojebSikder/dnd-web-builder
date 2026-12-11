import { escapeAttr, escapeHtml, safeUrl } from "../../../core/html";
import type { BlockDefinition } from "../../../core/types";
import { ASPECTS, button, heading, img, mediaPlaceholder, paragraph, pick, str, withCommon } from "../shared";

/** Image + title + text + link: the building block of feature grids and card carousels. */
export const cardBlock: BlockDefinition = {
  type: "card",
  label: "Card",
  icon: "🃏",
  category: "Media",
  schema: withCommon([
    { key: "image", label: "Image", type: "image" },
    { key: "imageAlt", label: "Image alt text", type: "text", visibleIf: (s) => !!s.image },
    {
      key: "aspect",
      label: "Image ratio",
      type: "select",
      default: "4/3",
      options: [
        { label: "Original", value: "auto" },
        { label: "Square (1:1)", value: "1/1" },
        { label: "Landscape (4:3)", value: "4/3" },
        { label: "Landscape (3:2)", value: "3/2" },
        { label: "Wide (16:9)", value: "16/9" },
        { label: "Portrait (3:4)", value: "3/4" },
      ],
    },
    { key: "title", label: "Title", type: "text", default: "Card title" },
    { key: "text", label: "Text", type: "textarea", default: "A short description that supports the title." },
    { key: "buttonLabel", label: "Link label", type: "text", default: "" },
    { key: "link", label: "Link", type: "url", help: "Makes the image and title clickable" },
    {
      key: "buttonStyle",
      label: "Link style",
      type: "select",
      default: "link",
      options: [
        { label: "Text link", value: "link" },
        { label: "Primary button", value: "primary" },
        { label: "Secondary button", value: "secondary" },
      ],
      visibleIf: (s) => !!str(s.buttonLabel).trim(),
    },
    {
      key: "variant",
      label: "Card style",
      type: "select",
      default: "plain",
      options: [
        { label: "Plain", value: "plain" },
        { label: "Boxed", value: "boxed" },
      ],
    },
  ]),
  render(block, ctx) {
    const s = block.settings;
    const aspect = pick(s.aspect, ASPECTS, "4/3");
    const style = aspect === "auto" ? "" : `aspect-ratio: ${aspect}; object-fit: cover`;
    const link = str(s.link).trim() ? safeUrl(s.link, "") : "";
    const href = link && link !== "#" ? escapeAttr(link) : "";
    const wrap = (html: string) => (html && href ? `<a class="wb-card__link" href="${href}" tabindex="-1">${html}</a>` : html);
    const image = img(s.image, s.imageAlt, { className: "wb-card__img", style });
    const media = image ? wrap(image) : mediaPlaceholder(ctx, "Add an image", "wb-card__placeholder");
    const title = str(s.title).trim();
    const titleHtml = title
      ? href
        ? `<h3 class="wb-card__title"><a href="${href}">${escapeHtml(title)}</a></h3>`
        : heading(title, "h3", "wb-card__title")
      : "";
    const variant = pick(s.variant, ["plain", "boxed"] as const, "plain");
    const btnStyle = pick(s.buttonStyle, ["link", "primary", "secondary"] as const, "link");
    return (
      `<div class="wb-card wb-card--${variant}">` +
      (media ? `<div class="wb-card__media">${media}</div>` : "") +
      `<div class="wb-card__body">` +
      titleHtml +
      paragraph(s.text, "wb-text wb-card__text") +
      (str(s.buttonLabel).trim() ? `<div class="wb-card__actions">${button(s.buttonLabel, s.link, btnStyle)}</div>` : "") +
      `</div></div>`
    );
  },
};
