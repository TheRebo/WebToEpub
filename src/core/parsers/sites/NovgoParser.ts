import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novgo.net", () => new NovgoParser());

export class NovgoParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            this.extractPartialChapterList,
            this.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("ul#idData");
        return util.hyperlinksToChapterList(menu);
    }

    getUrlsOfTocPages(dom: Document) {
        const options = [...dom.querySelectorAll<HTMLOptionElement>("#indexselect option")];
        // first option is the page already parsed
        return options.slice(1).map((o) => new URL(o.dataset.url ?? "", dom.baseURI).href);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.tit");
    }

    override extractAuthor(dom: Document) {
        const link = dom.querySelector("a[href*='/author/']");
        return link ? (link.textContent ?? "").trim() : super.extractAuthor(dom);
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("a[href*='/genre/']")];
        return tags.map((e) => (e.textContent ?? "").trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        const element = dom.querySelector("#novel-summary-inner");
        return element ? (element.textContent ?? "").trim() : super.extractDescription(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.pic");
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chapter-content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("span.chapter-title");
    }
}
