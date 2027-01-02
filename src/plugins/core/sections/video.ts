import { cssColor } from "../../../core/fields";
import { escapeAttr } from "../../../core/html";
import type { SectionDefinition } from "../../../core/types";
import { flow, legacy, num, omit, pick, str, upgradeBlocks, videoEmbed, withCommon } from "../shared";

const RATIOS = { "16/9": "16 / 9", "4/3": "4 / 3", "1/1": "1 / 1", "9/16": "9 / 16", "21/9": "21 / 9" } as const;

/** A video with any blocks around it (heading, text, buttons…), above, below or beside it. */
export const videoSection: SectionDefinition = {
  type: "video",
  label: "Video",
  icon: "▶️",
  category: "Media",
  version: 2,
  allowedBlocks: "*",
  schema: withCommon([
    {
      key: "url",
      label: "Video URL",
      type: "url",
      placeholder: "https://www.youtube.com/watch?v=…",
      help: "YouTube, Vimeo or a direct .mp4/.webm link",
    },
    { key: "title", label: "Accessible title", type: "text", default: "Video" },
    {
      key: "layout",
      label: "Content position",
      type: "select",
      default: "above",
      help: "Where the blocks sit",
      options: [
        { label: "Above the video", value: "above" },
        { label: "Below the video", value: "below" },
        { label: "Left of the video", value: "left" },
        { label: "Right of the video", value: "right" },
      ],
    },
    {
      key: "alignment",
      label: "Content alignment",
      type: "select",
      default: "left",
      options: [
        { label: "Left", value: "left" },
        { label: "Center", value: "center" },
        { label: "Right", value: "right" },
      ],
    },
    {
      key: "ratio",
      label: "Video shape",
      type: "select",
      default: "16/9",
      options: [
        { label: "Widescreen (16:9)", value: "16/9" },
        { label: "Cinema (21:9)", value: "21/9" },
        { label: "Classic (4:3)", value: "4/3" },
        { label: "Square", value: "1/1" },
        { label: "Vertical (9:16)", value: "9/16" },
      ],
    },
    { key: "videoWidth", label: "Video width", type: "range", min: 30, max: 100, step: 5, unit: "%", default: 100, help: "Above / below layouts" },
    { key: "frameRadius", label: "Video corner radius", type: "range", min: 0, max: 40, step: 2, unit: "px" },
    { key: "frameColor", label: "Letterbox color", type: "color", help: "Shown around videos of another shape" },
    { key: "autoplay", label: "Autoplay muted, loop (video files)", type: "boolean", default: false, help: "For .mp4 / .webm links; plays silently like a background video" },
  ]),
  // v1 kept the heading in settings
  upgrade(section) {
    const s = section.settings;
    const text = str(legacy(s, "heading", "")).trim();
    return {
      ...section,
      settings: omit(s, ["heading"]),
      blocks: [...upgradeBlocks(section.id, [text && { type: "heading", settings: { text, level: "h2" } }]), ...section.blocks],
    };
  },
  render(section, ctx) {
    const s = section.settings;
    const layout = pick(s.layout, ["above", "below", "left", "right"] as const, "above");
    const align = pick(s.alignment, ["left", "center", "right"] as const, "left");
    const ratio = RATIOS[pick(s.ratio, Object.keys(RATIOS) as (keyof typeof RATIOS)[], "16/9")];
    const embed = videoEmbed(s.url, s.title, ctx, { autoplay: s.autoplay === true });
    if (!embed && !section.blocks.length) return "";
    const frame = cssColor(s.frameColor);
    const vars =
      `--wb-video-ratio: ${ratio}; --wb-video-size: ${num(s.videoWidth, 30, 100, 100)}%` +
      (s.frameRadius !== undefined && s.frameRadius !== "" ? `; --wb-video-radius: ${num(s.frameRadius, 0, 40, 10)}px` : "") +
      (frame ? `; --wb-video-bg: ${frame}` : "");
    const content = section.blocks.length || ctx.mode === "editor" ? `<div class="wb-video-section__content">${flow(ctx, section, align)}</div>` : "";
    return (
      `<div class="wb-container"><div class="wb-video-section wb-video-section--${layout} wb-video-section--align-${align}${ratio === RATIOS["9/16"] ? " wb-video-section--vertical" : ""}" style="${escapeAttr(vars)}">` +
      content +
      `<div class="wb-video-section__media">${embed}</div></div></div>`
    );
  },
};
