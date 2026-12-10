import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("tongrenquan.org", () => new TongrenquanParser());

export class TongrenquanParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div.book_list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".read_chapterDetail");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".infos h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".date span");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".read_chapterName h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book_info");
    }

    override async fetchChapter(url: string) {
        const options = {
            makeTextDecoder: () => new TextDecoder("gbk"),
        };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".infos > p")];
    }
}
