import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("neobook.org", () => new NeobookParser());

interface NeobookChapterItem {
    data?: {
        title?: string;
        html?: string | null;
    };
}

interface NeobookJson {
    chapters: NeobookChapterItem[];
}

export class NeobookParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("div#book-about-chapters");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.book-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book-cover-wrapper");
    }

    override async fetchChapter(url: string) {
        const rawHTML = (await HttpClient.fetchHtml(url)).responseXML;
        const json = this.extractJson(rawHTML);
        return this.buildChapter(json, url);
    }

    extractJson(rawHTML: Document): NeobookJson {
        const prefix = "var data = ";
        const script =
            [...rawHTML.querySelectorAll("script")]
                .filter((s) => s.textContent.includes(prefix))
                .map((s) => s.textContent)[0] ?? "";
        return util.locateAndExtractJson(script, prefix) as NeobookJson;
    }

    buildChapter(json: NeobookJson, url: string) {
        const chapter = json.chapters.filter((c) => c?.data?.html != null)[0];
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = chapter?.data?.title ?? "";
        newDoc.content.appendChild(title);
        const content = util.sanitize(chapter?.data?.html ?? "");
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#book-about-description")];
    }
}
