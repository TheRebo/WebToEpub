import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("marxists.org", () => new MarxistsCNParser());

export class MarxistsCNParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("table[border='0']");
        if (!menu) {
            return [];
        }
        const chapterUrls = [];
        const links = menu.querySelectorAll("a");
        for (const link of links) {
            if (link.href && link.href.endsWith(".htm")) {
                chapterUrls.push({
                    sourceUrl: link.href,
                    title: link.textContent,
                });
            }
        }
        return chapterUrls;
    }

    override findContent(dom: Document) {
        return dom.querySelector("body");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("title0");
    }

    override extractLanguage() {
        return "cn";
    }

    override extractAuthor(dom: Document) {
        const element = dom.querySelector("author");
        return element === null ? "" : element.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("title");
    }

    override async fetchChapter(url: string) {
        // site does not tell us gbk is used to encode text
        const options = {
            makeTextDecoder: () => new TextDecoder("gbk"),
        };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }
}
