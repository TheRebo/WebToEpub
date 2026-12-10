import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("www.dudushuge.com", () => new DudushugeParser());

export class DudushugeParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocPage1chapters = DudushugeParser.extractPartialChapterList(dom);
        const urlsOfTocPages = DudushugeParser.getUrlsOfTocPages(dom);
        return await this.getChaptersFromAllTocPages(
            tocPage1chapters,
            DudushugeParser.extractPartialChapterList,
            urlsOfTocPages,
            chapterUrlsUI,
        );
    }

    static getUrlsOfTocPages(dom: Document) {
        return [
            ...dom.querySelectorAll<HTMLSelectElement>(".middle > select:nth-child(1) option"),
        ].map((opt) => new URL(opt.value, dom.baseURI).href);
    }

    static extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll("div.section-box:nth-child(4) > ul:nth-child(1) li a")].map(
            (a) => util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".top > h1:nth-child(1)");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.fix > p:nth-child(1)");

        return authorLabel?.textContent.replace("作者：", "").trim() ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh-CN";
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".desc")?.textContent.trim() ?? "";
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".imgbox");
    }
}
