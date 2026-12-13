import type { EditorHost } from "../types";
import { h, icon } from "../ui/dom";
import { AddPanel } from "./add-panel";
import { LayersPanel } from "./layers";
import { PagesPanel } from "./pages";

type Tab = "pages" | "add" | "layers";

/** Left sidebar with the Pages (when the host provides pages), Add and Layers tabs. */
export class Sidebar {
  readonly el: HTMLElement;
  private readonly host: EditorHost;
  private readonly add: AddPanel;
  private readonly layers: LayersPanel;
  private readonly pages: PagesPanel;
  private readonly tabs: Record<Tab, HTMLButtonElement>;
  private tab: Tab = "add";

  constructor(host: EditorHost) {
    this.host = host;
    this.add = new AddPanel(host);
    this.layers = new LayersPanel(host);
    this.pages = new PagesPanel(host);
    const tabBtn = (t: Tab, label: string, iconName: string) =>
      h("button", {
        class: "wbe-tab",
        attrs: { type: "button", role: "tab", id: `wbe-tab-${t}`, "aria-selected": "false" },
        html: `${icon(iconName, 14)}<span>${label}</span>`,
        on: { click: () => this.show(t) },
      });
    this.tabs = {
      pages: tabBtn("pages", "Pages", "pages"),
      add: tabBtn("add", "Add", "plus"),
      layers: tabBtn("layers", "Layers", "layers"),
    };
    this.el = h(
      "aside",
      { class: "wbe-sidebar", attrs: { "aria-label": "Pages, sections and layers" } },
      h("div", { class: "wbe-tabs", attrs: { role: "tablist" } }, this.tabs.pages, this.tabs.add, this.tabs.layers),
      h(
        "div",
        { class: "wbe-sidebar__panel", attrs: { role: "tabpanel" } },
        this.pages.el,
        this.add.el,
        this.layers.el,
      ),
    );
    this.syncPagesTab();
    this.show("add");
  }

  show(tab: Tab): void {
    if (tab === "pages" && !this.host.pages()) tab = "add";
    this.tab = tab;
    for (const t of Object.keys(this.tabs) as Tab[]) {
      this.tabs[t].setAttribute("aria-selected", String(t === tab));
      this.tabs[t].classList.toggle("is-active", t === tab);
    }
    this.pages.el.hidden = tab !== "pages";
    this.add.el.hidden = tab !== "add";
    this.layers.el.hidden = tab !== "layers";
    if (tab === "pages") this.pages.render();
    else this.update();
  }

  /** Page list changed (`editor.setPages`): show/hide the tab and re-render it. */
  pagesChanged(): void {
    this.syncPagesTab();
    if (this.tab === "pages") {
      if (this.host.pages()) this.pages.render();
      else this.show("add");
    }
  }

  private syncPagesTab(): void {
    this.tabs.pages.hidden = !this.host.pages();
  }

  /** Re-render the visible panel (cheap; called on document/selection changes). */
  update(): void {
    if (this.tab === "add") this.add.update();
    else if (this.tab === "layers") this.layers.render();
    // the pages list doesn't depend on the document
  }
}
