import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("travistranslations.com", () => new TravistranslationsParser());

export class TravistranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("section.mb-4 ul.grid a")].map((a) => ({
            sourceUrl: a.href,
            title: a.querySelector("span")?.textContent.trim() ?? "",
        }));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.reader-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1[title]");
    }

    override findChapterTitle(dom: Document) {
        const h2 = dom.querySelector("div.header h2");
        const span = h2?.parentElement?.querySelector("span")?.textContent ?? "";
        return (h2?.textContent ?? "") + " " + span;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#primary .container")?.replace("q=55", "q=100") ?? null;
    }

    override preprocessRawDom(webPageDom: Document) {
        if (webPageDom.body) {
            util.resolveLazyLoadedImages(webPageDom.body, "img");
        }
        this.addAuthorNotes(webPageDom);
    }

    addAuthorNotes(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        if (content?.parentElement) {
            for (const n of [...content.parentElement.querySelectorAll("div.py-1")]) {
                content.append(n);
            }
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div[property='description']")];
    }
}
