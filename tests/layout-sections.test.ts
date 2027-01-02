import { describe, expect, it } from "vitest";
import { corePlugin, createRegistry, renderSection, upgradeSection, type SectionNode } from "../src/index";

const registry = createRegistry(corePlugin);
const node = (type: string, settings: Record<string, unknown>, blocks: SectionNode["blocks"] = [], version?: number): SectionNode => ({
  id: "s1",
  type,
  settings,
  blocks,
  ...(version ? { version } : {}),
});
const heading = (text: string) => ({ id: "b1", type: "heading", settings: { text, level: "h2" } });

describe("divider", () => {
  it("is a plain line without blocks", () => {
    const html = renderSection(node("divider", { lineStyle: "dashed", thickness: 2 }), registry);
    expect(html).toContain("wb-divider-row--plain");
    expect(html).toContain("--wb-divider-style: dashed; --wb-divider-width: 2px");
    expect(html.match(/<hr/g)).toHaveLength(1);
  });

  it("puts its blocks on the line as a label, sanitizing the color", () => {
    const html = renderSection(node("divider", { labelPosition: "left", lineColor: "red;}x{", width: 60 }, [heading("Or")]), registry);
    expect(html).toContain("wb-divider-row--left");
    expect(html).toContain("--wb-divider-size: 60%");
    expect(html).not.toContain("x{");
    expect(html).toContain('<div class="wb-divider__label">');
    expect(html).toContain(">Or</h2>");
    expect(html.match(/<hr/g)).toHaveLength(2);
  });
});

describe("spacer", () => {
  it("keeps a phone height and hosts blocks", () => {
    expect(renderSection(node("spacer", { height: 80, mobileHeight: 24 }), registry)).toContain("--wb-spacer-h: 80px; --wb-spacer-h-sm: 24px");
    const html = renderSection(node("spacer", { height: 80, contentAlign: "end" }, [heading("Note")]), registry);
    expect(html).toContain("wb-spacer--content wb-spacer--end");
    expect(html).toContain("--wb-spacer-h-sm: 80px");
    expect(html).toContain(">Note</h2>");
  });
});

describe("video", () => {
  it("v1 heading becomes a Heading block", () => {
    const up = upgradeSection(node("video", { heading: "Watch", url: "https://youtu.be/dQw4w9WgXcQ" }), registry);
    expect(up.settings.heading).toBeUndefined();
    expect(up.blocks.map((b) => [b.type, b.settings.text])).toEqual([["heading", "Watch"]]);
  });

  it("lays blocks beside the video; files can autoplay muted", () => {
    const html = renderSection(
      node("video", { url: "https://example.com/a.mp4", layout: "right", ratio: "9/16", autoplay: true }, [heading("Story")], 2),
      registry,
    );
    expect(html).toContain("wb-video-section--right");
    expect(html).toContain("wb-video-section--vertical");
    expect(html).toContain("--wb-video-ratio: 9 / 16");
    expect(html).toContain("autoplay muted loop playsinline");
    expect(html).not.toContain("controls");
    expect(html).toContain(">Story</h2>");
  });
});
