/**
 * Carousel behaviour for markup produced by `carouselMarkup()` (core) — browser only.
 *
 * Contract:
 *   [data-wb-carousel]                       root; optional data-autoplay="<ms>", data-loop
 *     [data-wb-carousel-track]               holds a `.wb-blocks` or `.wb-carousel__slides` list (the scroller)
 *     [data-wb-carousel-prev] / -next]       buttons
 *     [data-wb-carousel-dots]                filled with one button per snap position
 *
 * Without JS the track is still a swipeable / scrollable scroll-snap strip.
 */

const ROOT = "[data-wb-carousel]";
const STATE = new WeakMap<HTMLElement, CarouselState>();

interface CarouselState {
  root: HTMLElement;
  scroller: HTMLElement;
  positions: number[];
  nextAutoplay: number;
  paused: boolean;
  onScroll: () => void;
  dotsSignature: string;
}

const reducedMotion = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The element that actually scrolls: the track, or the `.wb-blocks` list a section renders inside it. */
function scrollerOf(root: HTMLElement): HTMLElement | null {
  const track = root.querySelector<HTMLElement>("[data-wb-carousel-track]");
  if (!track || track.closest(ROOT) !== root) return null;
  const first = track.firstElementChild;
  return first instanceof HTMLElement &&
    (first.classList.contains("wb-blocks") || first.classList.contains("wb-carousel__slides"))
    ? first
    : track;
}

function slidesOf(scroller: HTMLElement): HTMLElement[] {
  return Array.from(scroller.children).filter(
    (c): c is HTMLElement => c instanceof HTMLElement && !c.hasAttribute("data-wb-editor-only"),
  );
}

/** Distinct scroll offsets the carousel can stop at (one per slide, clipped to the max scroll). */
function computePositions(scroller: HTMLElement): number[] {
  const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
  const base = scroller.getBoundingClientRect().left - scroller.scrollLeft;
  const out: number[] = [];
  for (const slide of slidesOf(scroller)) {
    const x = Math.min(max, Math.max(0, Math.round(slide.getBoundingClientRect().left - base)));
    if (!out.length || Math.abs(x - out[out.length - 1]!) > 4) out.push(x);
  }
  if (!out.length) out.push(0);
  return out;
}

function currentIndex(state: CarouselState): number {
  const x = state.scroller.scrollLeft;
  let best = 0;
  state.positions.forEach((p, i) => {
    if (Math.abs(p - x) < Math.abs(state.positions[best]! - x)) best = i;
  });
  return best;
}

function goTo(state: CarouselState, index: number, smooth = true): void {
  const n = state.positions.length;
  const loop = state.root.hasAttribute("data-loop");
  const i = loop ? ((index % n) + n) % n : Math.max(0, Math.min(n - 1, index));
  state.scroller.scrollTo({ left: state.positions[i]!, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
}

function update(state: CarouselState): void {
  const { root } = state;
  const index = currentIndex(state);
  const n = state.positions.length;
  const loop = root.hasAttribute("data-loop");

  const dots = root.querySelector<HTMLElement>("[data-wb-carousel-dots]");
  if (dots && dots.closest(ROOT) === root) {
    const signature = `${n}`;
    if (state.dotsSignature !== signature) {
      state.dotsSignature = signature;
      dots.replaceChildren(
        ...state.positions.map((_, i) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "wb-carousel__dot";
          b.setAttribute("data-wb-carousel-dot", String(i));
          b.setAttribute("aria-label", `Go to slide ${i + 1}`);
          return b;
        }),
      );
    }
    dots.hidden = n < 2;
    dots.querySelectorAll<HTMLElement>("[data-wb-carousel-dot]").forEach((d, i) => {
      if (i === index) d.setAttribute("aria-current", "true");
      else d.removeAttribute("aria-current");
    });
  }

  const prev = root.querySelector<HTMLButtonElement>("[data-wb-carousel-prev]");
  const next = root.querySelector<HTMLButtonElement>("[data-wb-carousel-next]");
  if (prev) prev.disabled = n < 2 || (!loop && index === 0);
  if (next) next.disabled = n < 2 || (!loop && index === n - 1);
  root.toggleAttribute("data-wb-carousel-single", n < 2);
}

function measure(state: CarouselState): void {
  state.positions = computePositions(state.scroller);
  update(state);
}

function autoplayDelay(root: HTMLElement): number {
  const ms = Number(root.getAttribute("data-autoplay"));
  return Number.isFinite(ms) && ms >= 1000 ? ms : 0;
}

/** Initialises (or re-binds after a re-render) a carousel root. */
function init(root: HTMLElement, resize: ResizeObserver | null): CarouselState | null {
  const scroller = scrollerOf(root);
  if (!scroller) return null;
  const existing = STATE.get(root);
  if (existing && existing.scroller === scroller) return existing;
  if (existing) existing.scroller.removeEventListener("scroll", existing.onScroll);

  let frame = 0;
  const state: CarouselState = {
    root,
    scroller,
    positions: [0],
    nextAutoplay: Date.now() + autoplayDelay(root),
    paused: false,
    dotsSignature: "",
    onScroll: () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update(state);
      });
    },
  };
  STATE.set(root, state);
  scroller.addEventListener("scroll", state.onScroll, { passive: true });
  resize?.observe(scroller);
  measure(state);
  return state;
}

/**
 * Makes every carousel inside `root` interactive (arrows, dots, keyboard, autoplay), including
 * carousels added later (the editor re-renders sections; client-side navigation swaps content).
 * Returns a cleanup function.
 */
export function mountCarousels(root: ParentNode = document): () => void {
  if (typeof document === "undefined") return () => {};
  const tracked = new Set<HTMLElement>();
  const resize =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver((entries) => {
          for (const e of entries) {
            const carousel = (e.target as HTMLElement).closest<HTMLElement>(ROOT);
            const state = carousel && STATE.get(carousel);
            if (state) measure(state);
          }
        })
      : null;

  const scan = () => {
    for (const el of tracked) {
      if (!el.isConnected) {
        const st = STATE.get(el);
        if (st) {
          resize?.unobserve(st.scroller);
          st.scroller.removeEventListener("scroll", st.onScroll);
        }
        STATE.delete(el);
        tracked.delete(el);
      }
    }
    root.querySelectorAll<HTMLElement>(ROOT).forEach((el) => {
      const before = STATE.get(el)?.scroller;
      const st = init(el, resize);
      if (!st) return;
      tracked.add(el);
      if (before && before !== st.scroller) resize?.unobserve(before);
    });
  };

  const onClick = (e: Event) => {
    const target = e.target instanceof Element ? e.target : null;
    const control = target?.closest<HTMLElement>(
      "[data-wb-carousel-prev], [data-wb-carousel-next], [data-wb-carousel-dot]",
    );
    const carousel = control?.closest<HTMLElement>(ROOT);
    const state = carousel && (STATE.get(carousel) ?? init(carousel, resize));
    if (!control || !state) return;
    e.preventDefault();
    const index = currentIndex(state);
    if (control.hasAttribute("data-wb-carousel-prev")) goTo(state, index - 1);
    else if (control.hasAttribute("data-wb-carousel-next")) goTo(state, index + 1);
    else goTo(state, Number(control.getAttribute("data-wb-carousel-dot")) || 0);
    state.nextAutoplay = Date.now() + autoplayDelay(state.root);
  };

  const onKey = (e: Event) => {
    const ke = e as KeyboardEvent;
    if (ke.key !== "ArrowLeft" && ke.key !== "ArrowRight") return;
    const target = ke.target instanceof HTMLElement ? ke.target : null;
    // only when focus is on the track itself or a carousel control (not inside form fields)
    if (!target || !(target.hasAttribute("data-wb-carousel-track") || target.closest("[data-wb-carousel-dots]"))) return;
    const carousel = target.closest<HTMLElement>(ROOT);
    const state = carousel && STATE.get(carousel);
    if (!state) return;
    e.preventDefault();
    goTo(state, currentIndex(state) + (ke.key === "ArrowRight" ? 1 : -1));
  };

  const pause = (e: Event, paused: boolean) => {
    const carousel = e.target instanceof Element ? e.target.closest<HTMLElement>(ROOT) : null;
    const state = carousel && STATE.get(carousel);
    if (!state) return;
    // leaving one child for another inside the same carousel is not "leaving"
    const related = (e as PointerEvent | FocusEvent).relatedTarget;
    if (!paused && related instanceof Node && carousel.contains(related)) return;
    state.paused = paused;
  };
  const onEnter = (e: Event) => pause(e, true);
  const onLeave = (e: Event) => pause(e, false);

  root.addEventListener("click", onClick);
  root.addEventListener("keydown", onKey);
  root.addEventListener("pointerover", onEnter);
  root.addEventListener("pointerout", onLeave);
  root.addEventListener("focusin", onEnter);
  root.addEventListener("focusout", onLeave);

  let scheduled = 0;
  const mutations =
    typeof MutationObserver !== "undefined"
      ? new MutationObserver(() => {
          if (scheduled) return;
          scheduled = requestAnimationFrame(() => {
            scheduled = 0;
            scan();
          });
        })
      : null;
  mutations?.observe(root, { childList: true, subtree: true });

  const timer = setInterval(() => {
    if (document.hidden || reducedMotion()) return;
    const now = Date.now();
    for (const el of tracked) {
      const state = STATE.get(el);
      const delay = autoplayDelay(el);
      if (!state || !delay) continue;
      if (state.paused) {
        state.nextAutoplay = now + delay;
        continue;
      }
      if (now < state.nextAutoplay) continue;
      state.nextAutoplay = now + delay;
      const index = currentIndex(state);
      // autoplay always wraps around, even without data-loop
      goTo(state, index + 1 >= state.positions.length ? 0 : index + 1);
    }
  }, 250);

  scan();

  return () => {
    clearInterval(timer);
    if (scheduled) cancelAnimationFrame(scheduled);
    mutations?.disconnect();
    resize?.disconnect();
    root.removeEventListener("click", onClick);
    root.removeEventListener("keydown", onKey);
    root.removeEventListener("pointerover", onEnter);
    root.removeEventListener("pointerout", onLeave);
    root.removeEventListener("focusin", onEnter);
    root.removeEventListener("focusout", onLeave);
    for (const el of tracked) {
      const st = STATE.get(el);
      st?.scroller.removeEventListener("scroll", st.onScroll);
      STATE.delete(el);
    }
    tracked.clear();
  };
}

/**
 * Scrolls the carousel containing `el` (if any) so `el`'s slide is visible.
 * The editor uses it when a slide is selected in the layers panel.
 */
export function revealInCarousel(el: Element, smooth = true): void {
  const carousel = el.closest<HTMLElement>(ROOT);
  if (!carousel) return;
  const scroller = scrollerOf(carousel);
  if (!scroller) return;
  const slide = slidesOf(scroller).find((s) => s === el || s.contains(el));
  if (!slide) return;
  const sr = scroller.getBoundingClientRect();
  const r = slide.getBoundingClientRect();
  if (r.left >= sr.left - 1 && r.right <= sr.right + 1) return;
  const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
  const left = Math.min(max, Math.max(0, scroller.scrollLeft + r.left - sr.left));
  scroller.scrollTo({ left, behavior: smooth && !reducedMotion() ? "smooth" : "auto" });
}
