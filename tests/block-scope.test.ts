// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { createRegistry, renderDocument, type Plugin } from "../src";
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
