import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

/*
  parser for liberspark.com
*/

//dead url/ parser
parserFactory.register("liberspark.com", () => new LibersparkParser());
//dead url
parserFactory.register("veratales.com", () => new LibersparkParser());

export class LibersparkParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        // Page in browser has chapter links reduced to 5
        // Fetch page again to get all chapter links.
        return HttpClient.wrapFetch(dom.baseURI).then(function (xhr) {
            const table = xhr.responseXML.querySelector("table#novel-chapters-list");
            return util.hyperlinksToChapterList(table).reverse();
        });
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter_body");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.card-header");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel-synopsis")];
    }
}
