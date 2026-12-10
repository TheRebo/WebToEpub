import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("gamefaqs.gamespot.com", () => new GamefaqsGamespotParser());

export class GamefaqsGamespotParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        let toc = dom.querySelector(".ftoc");
        if (toc !== null) {
            return this.linksToChapters(dom.baseURI, toc);
        }
        toc = dom.querySelector("div.main_content");
        if (toc !== null) {
            util.removeChildElementsMatchingSelector(toc, "nav.content_nav_wrap");
            return this.linksToChapters(dom.baseURI, toc);
        }
        return [];
    }

    linksToChapters(base: string, toc: Element) {
        if (!base.endsWith("/")) {
            base += "/";
        }
        const baseUrl = new URL(base);
        return [...toc.querySelectorAll("a")].map((link) => ({
            sourceUrl: new URL(link.getAttribute("href") ?? "", baseUrl).toString(),
            title: link.innerText.trim(),
        }));
    }

    override findContent(dom: Document) {
        return dom.querySelector("#faqwrap");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3.platform-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a.contrib1");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".ftoc");
        super.removeUnwantedElementsFromContentElement(element);
    }
}
