// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from "vitest";
import { corePlugin, createRegistry, renderSection } from "../src/index";
import { createSectionNode } from "../src/editor/state/operations";
import { mountCarousels } from "../src/runtime/carousel";

const registry = createRegistry(corePlugin);
const flush = () => new Promise((r) => setTimeout(r, 30));

describe("carousel runtime", () => {
  let cleanup: (() => void) | null = null;
  afterEach(() => {
    cleanup?.();
    cleanup = null;
    document.body.innerHTML = "";
  });

  it("binds arrows and dots, also for carousels added later", async () => {
    cleanup = mountCarousels(document.body);
    const section = { ...createSectionNode(registry, "carousel")!, id: "s_c", settings: { perView: 1 } };
    document.body.innerHTML = `<div class="wb-page">${renderSection(section, registry)}</div>`;
    await flush();
    const root = document.querySelector<HTMLElement>("[data-wb-carousel]")!;
    const prev = root.querySelector<HTMLButtonElement>("[data-wb-carousel-prev]")!;
    expect(prev.disabled).toBe(true); // at the start, no loop
    // clicking never throws, even when layout reports zero sizes (happy-dom)
    root.querySelector<HTMLButtonElement>("[data-wb-carousel-next]")!.click();
    expect(root.querySelector("[data-wb-carousel-dots]")).not.toBeNull();
  });

  it("cleans up", () => {
    const off = mountCarousels(document.body);
    expect(() => off()).not.toThrow();
  });
});
