import { describe, expect, it } from "vitest";
import {
  collectDataRequests,
  corePlugin,
  createRegistry,
  normalizeDocument,
  renderDocument,
  renderSection,
  upgradeDocument,
  upgradeSection,
  type PageDocument,
  type Plugin,
  type SectionNode,
} from "../src/index";
import { addSection, createSectionNode } from "../src/editor/state/operations";

const registry = createRegistry(corePlugin);

const legacyHero: SectionNode = {
  id: "s_hero",
  type: "hero",
  settings: {
    heading: "Spring sale",
    subheading: "Line one\nLine <two>",
    buttonLabel: "Shop",
    buttonLink: "/sale",
    image: "https://example.com/a.jpg",
    height: "large",
  },
  blocks: [],
};

describe("section upgrades (settings → blocks)", () => {
  it("moves legacy hero text into blocks and keeps visual settings", () => {
    const up = upgradeSection(legacyHero, registry);
    expect(up.version).toBe(2);
    expect(up.settings).toEqual({ image: "https://example.com/a.jpg", height: "large" });
    expect(up.blocks.map((b) => b.type)).toEqual(["heading", "text", "button"]);
    expect(up.blocks[0]!.settings).toEqual({ text: "Spring sale", level: "h1" });
    expect(up.blocks[1]!.settings.body).toBe("<p>Line one<br>Line &lt;two&gt;</p>");
    expect(up.blocks[2]!.settings).toMatchObject({ label: "Shop", link: "/sale" });
  });

  it("is deterministic (SSR-safe ids) and idempotent", () => {
    const a = upgradeSection(legacyHero, registry);
    const b = upgradeSection(legacyHero, registry);
    expect(a.blocks.map((x) => x.id)).toEqual(b.blocks.map((x) => x.id));
    expect(upgradeSection(a, registry)).toBe(a);
  });

  it("uses the old schema defaults for never-set keys", () => {
    const up = upgradeSection({ id: "s1", type: "hero", settings: {}, blocks: [] }, registry);
    expect(up.blocks[0]!.settings.text).toBe("Welcome to our store");
    expect(up.blocks).toHaveLength(3);
  });

  it("drops blocks for legacy values that were explicitly cleared", () => {
    const up = upgradeSection(
      { id: "s1", type: "hero", settings: { heading: "Hi", subheading: "", buttonLabel: "" }, blocks: [] },
      registry,
    );
    expect(up.blocks.map((b) => b.type)).toEqual(["heading"]);
  });

  it("converts FAQ and gallery lists into one block per item", () => {
    const faq = upgradeSection(
      { id: "s_f", type: "faq", settings: { heading: "Help", items: "Q1 | A1\nQ2 | A | B\n | orphan" }, blocks: [] },
      registry,
    );
    expect(faq.settings).toEqual({ heading: "Help" });
    expect(faq.blocks.map((b) => b.settings.question)).toEqual(["Q1", "Q2"]);
    expect(faq.blocks[1]!.settings.answer).toBe("<p>A | B</p>");

    const gallery = upgradeSection(
      { id: "s_g", type: "gallery", settings: { images: "https://e.com/1.jpg | One\nhttps://e.com/2.jpg" }, blocks: [] },
      registry,
    );
    expect(gallery.blocks.map((b) => b.type)).toEqual(["image", "image"]);
    expect(gallery.blocks[0]!.settings).toEqual({ src: "https://e.com/1.jpg", alt: "One" });
  });

  it("renders legacy documents identically to their upgraded form", () => {
    const doc = normalizeDocument({
      version: 2,
      order: ["s_hero", "s_nl"],
      sections: {
        s_hero: legacyHero,
        s_nl: { id: "s_nl", type: "newsletter", settings: { heading: "Join" }, blocks: [] },
      },
    });
    const upgraded = upgradeDocument(doc, registry);
    expect(upgraded).not.toBe(doc);
    expect(upgradeDocument(upgraded, registry)).toBe(upgraded);
    const html = renderDocument(doc, registry);
    expect(html).toBe(renderDocument(upgraded, registry));
    expect(html).toContain('data-block-type="heading"');
    expect(html).toContain("Spring sale");
    expect(html).toContain('data-wb-form="newsletter"');
  });

  it("keeps the version through normalizeDocument", () => {
    const doc = normalizeDocument({
      order: ["a"],
      sections: { a: { id: "a", type: "hero", version: 2, settings: {}, blocks: [] } },
    });
    expect(doc.sections.a!.version).toBe(2);
    // a v2 hero whose blocks were all deleted must stay empty
    expect(upgradeSection(doc.sections.a!, registry)).toBe(doc.sections.a);
  });

  it("stamps new sections with the definition version", () => {
    expect(createSectionNode(registry, "hero")!.version).toBe(2);
    expect(createSectionNode(registry, "columns")!.version).toBeUndefined();
    const res = addSection({ version: 2, order: [], sections: {} }, registry, "faq")!;
    expect(res.doc.sections[res.id]!.blocks.every((b) => b.type === "faq-item")).toBe(true);
  });

  it("logs and skips a throwing upgrade", () => {
    const bad: Plugin = {
      name: "bad",
      sections: [{ type: "boom", label: "Boom", version: 2, schema: [], upgrade: () => { throw new Error("x"); }, render: () => "ok" }],
    };
    const r = createRegistry(bad);
    const node: SectionNode = { id: "s", type: "boom", settings: {}, blocks: [] };
    const orig = console.error;
    console.error = () => {};
    try {
      expect(upgradeSection(node, r)).toBe(node);
    } finally {
      console.error = orig;
    }
  });
});

describe("block-level data requests", () => {
  const plugin: Plugin = {
    name: "data",
    blocks: [
      {
        type: "product-card",
        label: "Product",
        schema: [{ key: "product", label: "Product", type: "product" }],
        data: (b) => (b.settings.product ? [{ key: `p:${b.settings.product}`, type: "product", params: {} }] : []),
        render: (b, ctx) => String((ctx.data[`p:${b.settings.product}`] as { title?: string })?.title ?? ""),
      },
    ],
  };
  const r = createRegistry(corePlugin, plugin);

  it("collects requests from blocks and de-duplicates them", () => {
    const doc: PageDocument = {
      version: 2,
      order: ["s1"],
      sections: {
        s1: {
          id: "s1",
          type: "carousel",
          settings: {},
          blocks: [
            { id: "b1", type: "product-card", settings: { product: "mug" } },
            { id: "b2", type: "product-card", settings: { product: "mug" } },
            { id: "b3", type: "product-card", settings: {} },
          ],
        },
      },
    };
    expect(collectDataRequests(doc, r).map((x) => x.key)).toEqual(["p:mug"]);
    expect(renderDocument(doc, r, { data: { "p:mug": { title: "Blue mug" } } })).toContain("Blue mug");
  });
});

describe("carousel", () => {
  const node = (settings: Record<string, unknown>): SectionNode => ({
    ...createSectionNode(registry, "carousel")!,
    id: "s_c",
    settings,
  });

  it("renders the runtime contract around the blocks list", () => {
    const html = renderSection(node({ perView: 4, autoplay: true, interval: 3, loop: true }), registry);
    expect(html).toContain("data-wb-carousel");
    expect(html).toMatch(/data-wb-carousel-track[^>]*><div class="wb-blocks" data-blocks-for="s_c">/);
    expect(html).toContain('data-autoplay="3000"');
    expect(html).toContain("data-loop");
    expect(html).toContain("--wb-per-view: 4");
    expect(html.match(/data-block-type="card"/g)).toHaveLength(4);
  });

  it("never autoplays in the editor", () => {
    const html = renderSection(node({ autoplay: true }), registry, { mode: "editor" });
    expect(html).not.toContain("data-autoplay");
  });

  it("slideshow uses inside controls and slide blocks", () => {
    const html = renderSection({ ...createSectionNode(registry, "slideshow")!, id: "s_s" }, registry);
    expect(html).toContain("wb-carousel--controls-inside");
    expect(html.match(/data-block-type="slide"/g)).toHaveLength(2);
  });
});

describe("new blocks escape their content", () => {
  it("card, slide, quote, stat, logo, faq-item", () => {
    const evil = '<img src=x onerror="alert(1)">';
    const doc: PageDocument = {
      version: 2,
      order: ["s"],
      sections: {
        s: {
          id: "s",
          type: "container",
          settings: {},
          blocks: [
            { id: "b1", type: "card", settings: { title: evil, text: evil, link: "javascript:alert(1)", buttonLabel: evil } },
            { id: "b2", type: "slide", settings: { heading: evil, eyebrow: evil, text: evil } },
            { id: "b3", type: "quote", settings: { text: evil, author: evil, detail: evil, rating: 9 } },
            { id: "b4", type: "stat", settings: { value: evil, label: evil } },
            { id: "b5", type: "logo", settings: { name: evil, link: "javascript:x" } },
            { id: "b6", type: "faq-item", settings: { question: evil, answer: `<p>ok</p><script>alert(1)</script>` } },
          ],
        },
      },
    };
    const html = renderDocument(doc, registry);
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<script>");
    expect(html).toContain('aria-label="5 out of 5 stars"');
  });
});

describe("hero mobile options", () => {
  const hero = (settings: Record<string, unknown>): SectionNode => ({ id: "h", type: "hero", version: 2, settings, blocks: [] });

  it("adds a phone image, focal point, stacked layout and adaptive height", () => {
    const html = renderDocument(
      {
        version: 1,
        order: ["h"],
        sections: {
          h: hero({
            image: "https://example.com/wide.jpg",
            mobileImage: "https://example.com/tall.jpg",
            imagePosition: "top",
            mobileLayout: "stack",
            height: "adapt",
          }),
        },
      } as PageDocument,
      registry,
    );
    expect(html).toContain("wb-hero--adapt");
    expect(html).toContain("wb-hero--mobile-stack");
    expect(html).toContain("wb-hero--has-mobile-media");
    expect(html).toContain('src="https://example.com/tall.jpg"');
    expect(html).toContain("object-position: top");
  });

  it("ignores the mobile options without a background image", () => {
    const html = renderDocument(
      { version: 1, order: ["h"], sections: { h: hero({ mobileImage: "https://example.com/tall.jpg", mobileLayout: "stack" }) } } as PageDocument,
      registry,
    );
    expect(html).not.toContain("tall.jpg");
    expect(html).not.toContain("wb-hero--mobile-stack");
  });
});
