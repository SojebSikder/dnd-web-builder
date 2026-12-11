import type { SectionDefinition } from "../../../core/types";
import { flow, pick, withCommon } from "../shared";

/** A focused banner: eyebrow, heading, text and one or two buttons — all blocks. */
export const callToActionSection: SectionDefinition = {
  type: "call-to-action",
  label: "Call to action",
  icon: "📣",
  category: "Banners",
  allowedBlocks: "*",
  presetBlocks: [
    { type: "eyebrow", settings: { text: "Join the club" } },
    { type: "heading", settings: { text: "Ready to get started?", level: "h2" } },
    { type: "text", settings: { body: "<p>Sign up today and get 10% off your first order.</p>", size: "large", muted: true } },
    { type: "button", settings: { label: "Get started", link: "/", style: "primary" } },
    { type: "button", settings: { label: "Learn more", link: "/", style: "secondary" } },
  ],
  schema: withCommon([
    {
      key: "alignment",
      label: "Content alignment",
      type: "select",
      default: "center",
      options: [
        { label: "Left", value: "left" },
        { label: "Center", value: "center" },
      ],
    },
    {
      key: "scheme",
      label: "Panel",
      type: "select",
      default: "accent",
      options: [
        { label: "None (section background)", value: "none" },
        { label: "Accent", value: "accent" },
        { label: "Dark", value: "dark" },
      ],
    },
  ]),
  render(section, ctx) {
    const s = section.settings;
    const align = pick(s.alignment, ["left", "center"] as const, "center");
    const scheme = pick(s.scheme, ["none", "accent", "dark"] as const, "accent");
    return `<div class="wb-container"><div class="wb-cta wb-cta--${scheme} wb-cta--${align}">${flow(ctx, section, align)}</div></div>`;
  },
};
