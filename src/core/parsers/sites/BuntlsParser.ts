import { Parser } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("buntls.com", () => new BuntlsParser());

export class BuntlsParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 2600;
    }

    override async getChapterUrls(dom: Document) {
        const all = [...dom.querySelectorAll<HTMLAnchorElement>("#chapter-group-unassigned a")];

        const chapters = all.map((a) => ({
            sourceUrl: a.href,
            title: a.textContent ?? "",
        }));
        return chapters;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".story__identity-title h1")?.textContent ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".story__identity-title, .story__summary content-section")];
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>(".story__thumbnail img")?.src ?? null;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".chapter__title");
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapter-content");
    }

    override removeUnwantedElementsFromContentElement(content: Element) {
        const toremove = content.querySelectorAll("#load-content-button, .wpulike, script");
        for (const element of toremove) {
            element.remove();
        }
        this.makeHiddenElementsVisible(content);
        super.removeUnwantedElementsFromContentElement(content);
    }

    makeHiddenElementsVisible(content: Element) {
        [...content.querySelectorAll("div")]
            .filter((e) => e.style.display === "none")
            .forEach((e) => e.removeAttribute("style"));
    }
}
