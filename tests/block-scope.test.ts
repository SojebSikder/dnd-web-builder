// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { blockListMatches, createRegistry, renderDocument, sectionAllowsBlock, type Plugin } from "../src";
import { createEditor, type Editor } from "../src/editor";

const plugin: Plugin = {
  name: "test",
  sections: [
    {
      type: "wrap",
      label: "Wrap",
      schema: [],
      allowedBlocks: "*",
      render: (section, ctx) => ctx.renderBlocks(section, { who: "scoped" }),
    },
    {
      type: "nav",
      label: "Nav",
      schema: [],
      templates: ["header"],
      allowedBlocks: ["nav-link"],
      render: (section, ctx) => ctx.renderBlocks(section),
    },
  ],
  blocks: [
    { type: "who", label: "Who", schema: [], render: (_b, ctx) => String(ctx.globals.who ?? "none") },
    { type: "nav-link", label: "Nav link", schema: [], render: () => "link" },
  ],
};

describe("renderBlocks scope", () => {
  it("merges the scope into the globals of the section's blocks only", () => {
    const registry = createRegistry(plugin);
    const html = renderDocument(
      {
        version: 2,
        order: ["s1"],
        sections: { s1: { id: "s1", type: "wrap", settings: {}, blocks: [{ id: "b1", type: "who", settings: {} }] } },
      },
      registry,
      { globals: { who: "global" } },
    );
    expect(html).toContain(">scoped</div>");
  });
});

describe("add panel blocks", () => {
  let editor: Editor | null = null;
  afterEach(() => {
    editor?.destroy();
    editor = null;
    document.body.innerHTML = "";
  });

  const blockTypes = (template: string) => {
    const container = document.createElement("div");
    document.body.append(container);
    editor = createEditor({ container, registry: createRegistry(plugin), template });
    const types = [...container.querySelectorAll<HTMLElement>('.wbe-add__item[data-kind="block"]')].map((e) => e.dataset.type);
    editor.destroy();
    editor = null;
    return types;
  };

  it("leaves out blocks only another template's sections take", () => {
    expect(blockTypes("home")).toEqual(["who"]);
    expect(blockTypes("header")).toEqual(["who", "nav-link"]);
  });
});

describe("block list patterns", () => {
  it("matches allowedBlocks entries ending in * by prefix", () => {
    const def = { type: "x", label: "X", schema: [], allowedBlocks: ["text", "app:*"], render: () => "" };
    expect(sectionAllowsBlock(def, "text")).toBe(true);
    expect(sectionAllowsBlock(def, "app:reviews/stars")).toBe(true);
    expect(sectionAllowsBlock(def, "apps")).toBe(false);
    expect(blockListMatches(["*"], "anything")).toBe(false);
  });
});

describe("add panel block categories", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("groups blocks under their category; pattern-listed blocks follow the template rule of named blocks", () => {
    const grouped: Plugin = {
      name: "grouped",
      sections: [
        { type: "main", label: "Main", schema: [], templates: ["product"], allowedBlocks: ["promo:*"], render: () => "" },
      ],
      blocks: [
        { type: "plain", label: "Plain", category: "Basic", schema: [], render: () => "" },
        { type: "promo:banner", label: "Banner", category: "Promos", schema: [], render: () => "" },
      ],
    };
    const groupsOn = (template: string) => {
      const container = document.createElement("div");
      document.body.append(container);
      const editor = createEditor({ container, registry: createRegistry(grouped), template });
      const groups = [...container.querySelectorAll<HTMLElement>(".wbe-add__group")]
        .filter((g) => g.querySelector('[data-kind="block"]'))
        .map((g) => [
          g.querySelector(".wbe-add__category")?.textContent,
          [...g.querySelectorAll<HTMLElement>('[data-kind="block"]')].map((e) => e.dataset.type),
        ]);
      editor.destroy();
      return groups;
    };
    expect(groupsOn("product")).toEqual([
      ["Basic", ["plain"]],
      ["Promos", ["promo:banner"]],
    ]);
    // only a product-template section takes promo:* blocks
    expect(groupsOn("home")).toEqual([["Basic", ["plain"]]]);
  });
});
