/**
 * dnd-web-builder/runtime — optional, browser-only behaviour for interactive sections
 * (currently carousels). Builder HTML stays static SSR markup; call `mountRuntime()` once on the
 * client and it also picks up content rendered later.
 */
import { mountCarousels, revealInCarousel } from "./carousel";

export { mountCarousels, revealInCarousel };

/** Mounts every interactive behaviour under `root`. Returns a cleanup function. */
export function mountRuntime(root: ParentNode = document): () => void {
  const cleanups = [mountCarousels(root)];
  return () => cleanups.forEach((fn) => fn());
}
