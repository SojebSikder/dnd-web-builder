import type { Plugin } from "../../core/types";
import { buttonBlock } from "./blocks/button";
import { cardBlock } from "./blocks/card";
import { contactFormBlock } from "./blocks/contact-form";
import { dividerBlock } from "./blocks/divider";
import { eyebrowBlock } from "./blocks/eyebrow";
import { faqItemBlock } from "./blocks/faq-item";
import { headingBlock } from "./blocks/heading";
import { iconTextBlock } from "./blocks/icon-text";
import { imageBlock } from "./blocks/image";
import { logoBlock } from "./blocks/logo";
import { newsletterFormBlock } from "./blocks/newsletter-form";
import { quoteBlock } from "./blocks/quote";
import { slideBlock } from "./blocks/slide";
import { spacerBlock } from "./blocks/spacer";
import { statBlock } from "./blocks/stat";
import { textBlock } from "./blocks/text";
import { videoBlock } from "./blocks/video";
import { callToActionSection } from "./sections/call-to-action";
import { carouselSection } from "./sections/carousel";
import { columnsSection } from "./sections/columns";
import { contactFormSection } from "./sections/contact-form";
import { containerSection } from "./sections/container";
import { dividerSection } from "./sections/divider";
import { faqSection } from "./sections/faq";
import { gallerySection } from "./sections/gallery";
import { heroSection } from "./sections/hero";
import { imageWithTextSection } from "./sections/image-with-text";
import { newsletterSection } from "./sections/newsletter";
import { richTextSection } from "./sections/rich-text";
import { slideshowSection } from "./sections/slideshow";
import { spacerSection } from "./sections/spacer";
import { statsSection } from "./sections/stats";
import { videoSection } from "./sections/video";

/** Generic, commerce-agnostic sections & blocks. */
export const corePlugin: Plugin = {
  name: "core",
  sections: [
    heroSection,
    slideshowSection,
    callToActionSection,
    richTextSection,
    imageWithTextSection,
    columnsSection,
    containerSection,
    carouselSection,
    gallerySection,
    statsSection,
    faqSection,
    newsletterSection,
    contactFormSection,
    videoSection,
    spacerSection,
    dividerSection,
  ],
  blocks: [
    headingBlock,
    eyebrowBlock,
    textBlock,
    buttonBlock,
    imageBlock,
    cardBlock,
    slideBlock,
    quoteBlock,
    iconTextBlock,
    statBlock,
    logoBlock,
    faqItemBlock,
    videoBlock,
    newsletterFormBlock,
    contactFormBlock,
    spacerBlock,
    dividerBlock,
  ],
};
