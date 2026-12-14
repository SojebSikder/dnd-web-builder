// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { renderField } from "../src/editor/panels/fields";
import type { FieldSchema } from "../src/core/types";

const flush = () => new Promise((r) => setTimeout(r, 0));

function mount(field: FieldSchema, value: string, link?: (current: string) => Promise<{ url: string; label: string } | null>) {
  const onChange = vi.fn();
  const el = renderField({ field, value, id: "f", onChange, onCommitBoundary: () => {}, pickers: link ? { link } : undefined });
  document.body.replaceChildren(el);
  return { el, onChange };
}

describe("link fields", () => {
  it("url fields open the link picker with the current value and apply the pick", async () => {
    const link = vi.fn(async () => ({ url: "/blogs/news", label: "News" }));
    const { el, onChange } = mount({ key: "link", label: "Link", type: "url" }, "/old", link);
    el.querySelector("button")!.click();
    await flush();
    expect(link).toHaveBeenCalledWith("/old");
    expect(onChange).toHaveBeenCalledWith("/blogs/news");
    expect(el.querySelector("input")!.value).toBe("/blogs/news");
  });

  it("url fields stay a plain input without a link picker", () => {
    const { el } = mount({ key: "link", label: "Link", type: "url" }, "");
    expect(el.tagName).toBe("INPUT");
  });

  it("link lists append a 'Label | /path' line", async () => {
    const link = vi.fn(async () => ({ url: "/pages/about", label: "About | us" }));
    const { el, onChange } = mount({ key: "links", label: "Links", type: "list", links: true }, "Shop | /products\n", link);
    el.querySelector("button")!.click();
    await flush();
    expect(onChange).toHaveBeenCalledWith("Shop | /products\nAbout us | /pages/about");
  });
});
