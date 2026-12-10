import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("readnovelfull.com", () => new ReadNovelFullParser());

export class ReadNovelFullParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = ReadNovelFullParser.extractChapterList(dom);
        if (0 < chapters.length) {
            return Promise.resolve(chapters);
        }
        return ReadNovelFullParser.fetchChapterList(dom);
    }

    static fetchChapterList(dom: Document) {
        const novelId = dom.querySelector("div#rating")?.getAttribute("data-novel-id");
        const url = `https://readnovelfull.com/ajax/chapter-archive?novelId=${novelId}`;
        return HttpClient.wrapFetch(url).then(function (xhr) {
            return ReadNovelFullParser.extractChapterList(xhr.responseXML);
        });
    }

    static extractChapterList(dom: Document) {
        return [...dom.querySelectorAll("ul.list-chapter a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chr-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3.title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("ul.info li:nth-of-type(2) a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("a.chr-title")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.desc-text")];
    }
}
