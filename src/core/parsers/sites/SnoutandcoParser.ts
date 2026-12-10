import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("snoutandco.ca", () => new SnoutandcoParser());

export class SnoutandcoParser extends Parser {
    static titles: Map<string, string | undefined> = new Map();

    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const menu = dom.querySelector("ul.list-group");
        const chapterList = util.hyperlinksToChapterList(menu);

        // save titles to add back when fetch chapter content
        SnoutandcoParser.titles = new Map();
        chapterList.forEach((l) => SnoutandcoParser.titles.set(l.sourceUrl, l.title));

        return chapterList;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1#book-title");
    }

    override async fetchChapter(url: string) {
        const params = new URL(url).searchParams;
        const folder = params.get("folder");
        const chapter = params.get("chapter");
        const contentUrl = `https://snoutandco.ca/${folder}/chapters/${chapter}`;
        const contentText = await HttpClient.fetchText(contentUrl);
        return this.buildChapter(contentText, url);
    }

    buildChapter(contentText: string, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = SnoutandcoParser.titles.get(url) ?? null;
        newDoc.content.appendChild(title);
        Parser.addTextToChapterContent(newDoc, contentText);
        return newDoc.dom;
    }
}
