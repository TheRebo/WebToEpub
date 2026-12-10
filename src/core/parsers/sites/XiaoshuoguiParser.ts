import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("xiaoshuogui.com", () => new XiaoshuoguiParser());

export class XiaoshuoguiParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("#chapterList");
        return Promise.resolve(util.hyperlinksToChapterList(menu));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#mlfy_main_text");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.d_title h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("span.p_author a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override extractLanguage() {
        return "zh";
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#bookinfo");
    }

    override fetchChapter(url: string) {
        // site does not tell us gb18030 is used to encode text
        return HttpClient.wrapFetch(url, this.makeOptions()).then(function (xhr) {
            return Promise.resolve(xhr.responseXML);
        });
    }

    makeOptions() {
        return {
            makeTextDecoder: () => new TextDecoder("gb18030"),
        };
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#bookinfo div.bookright")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "script");
    }
}
