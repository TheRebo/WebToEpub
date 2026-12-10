import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NovelgoChapterJson {
    post_title: string;
    permalink: string;
}

parserFactory.register("novelgo.id", () => new NovelgoParser());

export class NovelgoParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const path = new URL(dom.baseURI).pathname.split("/").filter((p) => p !== "");
        const category = path[path.length - 1];
        const url =
            "https://novelgo.id/wp-json/noveils/v1/chapters?paged=1&perpage=10000&category=" +
            category;
        const json = (await HttpClient.fetchJson<NovelgoChapterJson[]>(url)).json;
        return json.map(this.jsonToChapter);
    }

    jsonToChapter(json: NovelgoChapterJson) {
        let title = json.post_title;
        const index = title.indexOf("Chapter");
        if (0 < index) {
            title = title.substring(index);
        }
        return {
            sourceUrl: json.permalink,
            title: title.replace("&#8211", "-"),
            newArc: null,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter-post-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".novel-title");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "ins, div.code-block-label, .code-block");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#chapter-post-title");
    }

    override findCoverImageUrl(dom: Document) {
        const div = dom.querySelector("div.novel-thumbnail");
        return util.extractUrlFromBackgroundImage(div);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div#noveils-about-tab .line-height-30 p")];
    }
}
