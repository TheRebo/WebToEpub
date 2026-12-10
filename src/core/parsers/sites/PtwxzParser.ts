import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("piaotia.com", () => new PtwxzParser());

export class PtwxzParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const tocUrl = dom.querySelector<HTMLAnchorElement>(
            "#content table tbody tr td table caption a",
        )?.href;
        if (!tocUrl) {
            return [];
        }
        const tocDom = await this.fetchChapter(tocUrl);
        const table = tocDom.querySelector("div.centent");
        return table ? util.hyperlinksToChapterList(table) : [];
    }

    override findContent(dom: Document) {
        return dom.querySelector("body");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("#content table table table h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "#guild, #shop, .toplink, table, #feit2, #Commenddiv, .bottomlink",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override async fetchChapter(url: string) {
        // site does not tell us gbk is used to encode text
        const options = { makeTextDecoder: () => new TextDecoder("gbk") };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    override findCoverImageUrl(dom: Document) {
        return (
            dom.querySelector<HTMLImageElement>("#content table table a:not([tiptitle]) img")
                ?.src ?? null
        );
    }
}
