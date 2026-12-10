import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

/*
  parses www.noveluniverse.com
*/

//dead url/ parser
parserFactory.register("noveluniverse.com", () => new NovelUniverseParser());

export class NovelUniverseParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        return NovelUniverseParser.fetchRestOfToc(dom, []);
    }

    static fetchRestOfToc(dom: Document, chapterList: Chapter[]): Promise<Chapter[]> {
        const nextPage = NovelUniverseParser.urlOfNextToC(dom);
        const newChapters = NovelUniverseParser.extractPartialChapterList(dom);
        chapterList = chapterList.concat(newChapters);
        const firstNextPage = nextPage[0];
        if (!firstNextPage) {
            return Promise.resolve(chapterList);
        }
        return HttpClient.wrapFetch(firstNextPage.href).then(function (xhr) {
            return NovelUniverseParser.fetchRestOfToc(xhr.responseXML, chapterList);
        });
    }

    static urlOfNextToC(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("div.allPagesStyle a")].filter(
            (link) => link.textContent === "Next",
        );
    }

    static extractPartialChapterList(dom: Document) {
        const list = dom.querySelector("ul#chapters");
        return util.hyperlinksToChapterList(list);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.top_loc");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.info h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const review = element.querySelector("div.star-review");
        if (review != null) {
            review.parentElement?.remove();
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.img");
    }
}
