import type { Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("wanderinginn.com", () => new WanderinginnParser());

export class WanderinginnParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [
            ...dom.querySelectorAll("#table-of-contents a:not(.book-title-num, .volume-book-card)"),
        ].map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#reader-content");
    }

    override findChapterTitle(dom: Document) {
        const titles = [
            ...dom.querySelectorAll("div.post h2.elementor-heading-title, div#reader-content"),
        ];
        let previous = null;
        for (const title of titles) {
            if (title.id === "reader-content") {
                return previous?.textContent?.trim();
            }
            previous = title;
        }
        return null;
    }

    override extractTitleImpl() {
        return "The Wandering Inn";
    }

    override extractAuthor() {
        return "pirateaba";
    }

    override removeNextAndPreviousChapterHyperlinks(_webPage: Chapter, content: Element) {
        util.removeElements(content.querySelectorAll("a[href*='https://wanderinginn.com/']"));
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        if (content) {
            // Add italics to all .mrsha-write elements
            // "mrsha-write" used to be italics, but is now is a custom font in the
            // web reader which doesn't get copied over to the epub. This fixes that.
            for (const element of content.querySelectorAll(".mrsha-write")) {
                element.setAttribute("style", "font-style: italic;");
            }

            // Add iBooks dark theme class to spans with color styles
            // This allows apple iBooks to display colors in dark mode, for specific elements.
            // The Wandering Inn colors were already meant to be displayed in dark mode, so this works great!
            for (const span of content.querySelectorAll("span[style*='color:']")) {
                span.classList.add("ibooks-dark-theme-use-custom-text-color");
            }
        }
    }
}
