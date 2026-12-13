// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { corePlugin, createRegistry } from "../src";
import { createEditor, type Editor } from "../src/editor";

let editor: Editor | null = null;
afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = "";
});

function mount(pages?: Parameters<typeof createEditor>[0]["pages"]) {
  const container = document.createElement("div");
  document.body.append(container);
  editor = createEditor({ container, registry: createRegistry(corePlugin), pages });
  return container;
}

describe("sidebar pages tab", () => {
  it("is hidden without options.pages", () => {
    const c = mount();
    expect(c.querySelector<HTMLElement>("#wbe-tab-pages")!.hidden).toBe(true);
  });

  it("lists grouped pages, highlights the current one and calls onSelect", () => {
    const onSelect = vi.fn();
    const c = mount({
      items: [
        { id: "1", label: "Home page", group: "Home" },
        { id: "2", label: "Default product", group: "Products" },
        { id: "3", label: "sale", group: "Products", description: "Alternate" },
      ],
      current: "1",
      onSelect,
    });
    const tab = c.querySelector<HTMLButtonElement>("#wbe-tab-pages")!;
    expect(tab.hidden).toBe(false);
    tab.click();
    const headings = [...c.querySelectorAll(".wbe-pages__heading")].map((e) => e.textContent);
    expect(headings).toEqual(["Home", "Products"]);
    const items = [...c.querySelectorAll<HTMLElement>(".wbe-pages__item")];
    expect(items).toHaveLength(3);
    expect(items[0]!.classList.contains("is-current")).toBe(true);
    items[0]!.click(); // current page → no-op
    items[2]!.click();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith("3", editor);
  });

  it("setPages replaces the list and null hides the tab", () => {
    const c = mount({ items: [{ id: "1", label: "Home" }], onSelect: () => {} });
    c.querySelector<HTMLButtonElement>("#wbe-tab-pages")!.click();
    editor!.setPages([{ id: "1", label: "Home" }, { id: "2", label: "About" }], "2");
    expect(c.querySelectorAll(".wbe-pages__item")).toHaveLength(2);
    expect(c.querySelector(".wbe-pages__item.is-current")!.textContent).toBe("About");
    editor!.setPages(null);
    expect(c.querySelector<HTMLElement>("#wbe-tab-pages")!.hidden).toBe(true);
    expect(c.querySelector<HTMLElement>("#wbe-tab-add")!.classList.contains("is-active")).toBe(true);
  });
});
