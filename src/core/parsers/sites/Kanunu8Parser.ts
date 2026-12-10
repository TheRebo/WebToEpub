import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("kanunu8.com", () => new Kanunu8Parser());

export class Kanunu8Parser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector(".mulu-list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#neirong");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".catalog h1");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector(".catalog .info");
        if (author) {
            return author.textContent.replace(/^作者：/, "").trim();
        }
        return super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override extractDescription(dom: Document) {
        const description = dom.querySelector(".intro");
        return description ? description.textContent.trim() : "";
    }

    override async fetchChapter(url: string) {
        const options = {
            makeTextDecoder: () => new TextDecoder("gbk"),
        };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }
}
