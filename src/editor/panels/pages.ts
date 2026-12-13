import type { EditorHost, EditorPage } from "../types";
import { h, icon } from "../ui/dom";

/** "Pages" tab: every page the host passed in `options.pages`, grouped and searchable; click to switch. */
export class PagesPanel {
  readonly el: HTMLElement;
  private readonly host: EditorHost;
  private readonly list: HTMLElement;
  private readonly search: HTMLInputElement;

  constructor(host: EditorHost) {
    this.host = host;
    this.search = h("input", {
      class: "wbe-input wbe-search__input",
      attrs: { type: "search", placeholder: "Search pages", "aria-label": "Search pages" },
    });
    this.list = h("div", { class: "wbe-pages__list", attrs: { role: "listbox", "aria-label": "Pages" } });
    this.el = h(
      "div",
      { class: "wbe-pages" },
      h("div", { class: "wbe-search" }, h("span", { class: "wbe-search__icon", html: icon("search", 14) }), this.search),
      this.list,
    );
    const d = host.disposer;
    d.listen(this.search, "input", () => this.render());
    d.listen(this.list, "click", (e) => this.activate(e.target));
    d.listen(this.list, "keydown", (e) => {
      const k = (e as KeyboardEvent).key;
      if (k !== "Enter" && k !== " ") return;
      e.preventDefault();
      this.activate(e.target);
    });
  }

  render(): void {
    const opts = this.host.pages();
    this.list.textContent = "";
    if (!opts) return;
    const q = this.search.value.trim().toLowerCase();
    const items = opts.items.filter(
      (p) => !q || `${p.label} ${p.group ?? ""} ${p.description ?? ""}`.toLowerCase().includes(q),
    );
    if (!items.length) {
      this.list.append(h("p", { class: "wbe-muted wbe-pad", text: q ? "No matches." : "No pages." }));
      return;
    }
    const groups = new Map<string, EditorPage[]>();
    for (const p of items) {
      const g = p.group ?? "";
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g)!.push(p);
    }
    for (const [group, pages] of groups) {
      this.list.append(
        h(
          "div",
          { class: "wbe-pages__group", attrs: { role: "group", "aria-label": group || "Pages" } },
          group ? h("div", { class: "wbe-pages__heading", text: group }) : null,
          pages.map((p) => {
            const current = p.id === opts.current;
            return h(
              "div",
              {
                class: `wbe-pages__item${current ? " is-current" : ""}`,
                attrs: {
                  role: "option",
                  tabindex: "0",
                  title: p.label,
                  "aria-selected": String(current),
                  "aria-current": current ? "page" : null,
                },
                dataset: { id: p.id },
              },
              h("span", { class: "wbe-pages__label", text: p.label }),
              p.description ? h("span", { class: "wbe-pages__desc", text: p.description }) : null,
            );
          }),
        ),
      );
    }
  }

  private activate(target: EventTarget | null): void {
    const item = target instanceof Element ? target.closest<HTMLElement>(".wbe-pages__item") : null;
    const id = item?.dataset.id;
    const opts = this.host.pages();
    if (!id || !opts || id === opts.current) return;
    try {
      opts.onSelect(id, this.host.editor);
    } catch (err) {
      console.error("[dnd-web-builder] pages.onSelect failed", err);
    }
  }
}
