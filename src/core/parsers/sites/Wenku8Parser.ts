import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("wenku8.net", () => new Wenku8Parser());

export class Wenku8Parser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const id = Wenku8Parser.extractBookId(dom);
        const tocUrl = ` https://www.wenku8.net/modules/article/reader.php?aid=${id}`;
        return HttpClient.wrapFetch(tocUrl, this.makeOptions()).then(function (xhr) {
            const menu = xhr.responseXML.querySelector("table");
            return Promise.resolve(util.hyperlinksToChapterList(menu));
        });
    }

    static extractBookId(dom: Document) {
        const path = new URL(dom.baseURI).pathname.split("/");
        return (path[path.length - 1] ?? "").split(".")[0];
    }

    override findContent(dom: Document) {
        return dom.querySelector("#contentmain");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("tbody td b")?.textContent;
    }

    override extractLanguage() {
        return "zh";
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "ul#contentdp");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#content");
    }

    override fetchChapter(url: string) {
        // site does not tell us GBK is used to encode text
        return HttpClient.wrapFetch(url, this.makeOptions()).then(function (xhr) {
            return Promise.resolve(xhr.responseXML);
        });
    }

    makeOptions() {
        return {
            makeTextDecoder: () => new TextDecoder("GBK"),
        };
    }
}
