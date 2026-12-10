import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("yushubo.net", () => new YushuboParser());

export class YushuboParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.baseURI.replace("book_", "list_other_");
        const tocDoc = (await HttpClient.wrapFetch(tocUrl)).responseXML;
        const menu = tocDoc.querySelector("ul.chapter-list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.article-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".bigpic");
    }

    override async fetchChapter(url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        let dom = (await HttpClient.wrapFetch(url)).responseXML;
        const title = this.findChapterTitle(dom);
        if (title !== null) {
            newDoc.content.appendChild(title);
        }
        const content = this.findRawContent(dom);
        if (content !== null) {
            newDoc.content.appendChild(content);
        }
        let nextPageUrl = this.findNextPageUrl(dom);
        while (nextPageUrl != null) {
            dom = (await HttpClient.wrapFetch(nextPageUrl)).responseXML;
            const nextContent = this.findRawContent(dom);
            if (nextContent !== null) {
                newDoc.content.appendChild(nextContent);
            }
            nextPageUrl = this.findNextPageUrl(dom);
        }
        return newDoc.dom;
    }

    findRawContent(dom: Document) {
        return dom.querySelector("#BookText");
    }

    findNextPageUrl(dom: Document) {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("div.articlebtn a")]
            .filter((a) => a.textContent === "下一页")
            .slice(-1);
        return links[0]?.href;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".book-intro")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "ul.lastchapter");
        return node;
    }
}
