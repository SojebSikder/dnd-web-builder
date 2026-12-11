import type { PageDocument } from "../index";

/** A v2 home page using core sections + the demo data section. */
export const homeDocument: PageDocument = {
  version: 2,
  order: ["s_hero", "s_features", "s_products", "s_story", "s_reviews", "s_stats", "s_faq", "s_cta", "s_news"],
  sections: {
    // block-based sections (v2) — the hero / story / FAQ / newsletter below are stored in the
    // legacy v1 shape on purpose: they are upgraded to blocks when the editor opens them
    s_reviews: {
      id: "s_reviews",
      type: "carousel",
      settings: { heading: "What customers say", perView: 3, dots: true, arrows: true },
      blocks: [
        { id: "b_r1", type: "quote", settings: { text: "Beautifully made and arrived in two days.", author: "Maya R.", detail: "Verified buyer", rating: 5, variant: "card" } },
        { id: "b_r2", type: "quote", settings: { text: "The linen throw is even softer in person.", author: "Daniel K.", detail: "Verified buyer", rating: 5, variant: "card" } },
        { id: "b_r3", type: "quote", settings: { text: "My new favourite shop for gifts.", author: "Priya S.", detail: "Verified buyer", rating: 4, variant: "card" } },
        { id: "b_r4", type: "quote", settings: { text: "Plastic-free packaging, great touch.", author: "Leo M.", detail: "Verified buyer", rating: 5, variant: "card" } },
      ],
    },
    s_stats: {
      id: "s_stats",
      type: "stats",
      settings: { textAlign: "center", backgroundColor: "#f7f5f2", columns: "3" },
      blocks: [
        { id: "b_st1", type: "stat", settings: { value: "12k+", label: "Happy customers" } },
        { id: "b_st2", type: "stat", settings: { value: "4.9★", label: "Average rating" } },
        { id: "b_st3", type: "stat", settings: { value: "30", label: "Day free returns" } },
      ],
    },
    s_cta: {
      id: "s_cta",
      type: "call-to-action",
      settings: { scheme: "dark" },
      blocks: [
        { id: "b_cta1", type: "eyebrow", settings: { text: "Members only" } },
        { id: "b_cta2", type: "heading", settings: { text: "Get 10% off your first order", level: "h2" } },
        { id: "b_cta3", type: "button", settings: { label: "Join now", link: "/account", style: "primary" } },
        { id: "b_cta4", type: "button", settings: { label: "Learn more", link: "/pages/club", style: "secondary" } },
      ],
    },
    s_hero: {
      id: "s_hero",
      type: "hero",
      settings: {
        heading: "Everyday goods, thoughtfully made",
        subheading: "Small-batch essentials for your home, designed to last.",
        image: "https://picsum.photos/seed/wb-hero/1600/900",
        imageAlt: "Living room with natural light",
        overlayOpacity: 45,
        buttonLabel: "Shop the collection",
        buttonLink: "/collections/all",
        height: "large",
      },
      blocks: [],
    },
    s_features: {
      id: "s_features",
      type: "columns",
      settings: { heading: "Why shop with us", columns: "3", textAlign: "center" },
      blocks: [
        { id: "b_f1", type: "icon-text", settings: { icon: "🚚", title: "Free shipping", text: "On every order over $50." } },
        { id: "b_f2", type: "icon-text", settings: { icon: "↩️", title: "30-day returns", text: "Changed your mind? No problem." } },
        { id: "b_f3", type: "icon-text", settings: { icon: "🌱", title: "Sustainably sourced", text: "Materials we are proud of." } },
      ],
    },
    s_products: {
      id: "s_products",
      type: "featured-products",
      settings: { heading: "Bestsellers", collection: "bestsellers", limit: 4 },
      blocks: [],
    },
    s_story: {
      id: "s_story",
      type: "image-with-text",
      settings: {
        image: "https://picsum.photos/seed/wb-story/1000/750",
        heading: "Our story",
        body: "<p>We started in a tiny workshop with a simple idea: <strong>make fewer, better things</strong>.</p><ul><li>Designed in-house</li><li>Made by independent makers</li></ul>",
        buttonLabel: "Read more",
        buttonLink: "/pages/about",
        imagePosition: "right",
        backgroundColor: "#f7f5f2",
      },
      blocks: [],
    },
    s_faq: { id: "s_faq", type: "faq", settings: {}, blocks: [] },
    s_news: { id: "s_news", type: "newsletter", settings: {}, blocks: [] },
  },
};

/** A legacy v1 document (no version, optional blocks) — normalizeDocument upgrades it. */
export const legacyV1Document = {
  order: ["header", "content"],
  sections: {
    header: { id: "header", type: "container", settings: {} },
    content: {
      id: "content",
      type: "rich-text",
      settings: { heading: "About Us" },
      blocks: [{ id: "b1", type: "text", settings: { text: "We are building a modern block editor." } }],
    },
  },
};
