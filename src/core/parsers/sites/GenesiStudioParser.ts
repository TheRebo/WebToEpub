import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface GenesisRootData {
    chapters: number;
    novel: number;
    content: number;
}

interface GenesisChaptersGroup {
    free: number;
    premium: number;
}

interface GenesisChapterRef {
    id: number;
    chapter_title: number;
    chapter_number: number;
}

interface GenesisNovelRef {
    novel_title: number;
    author: number;
    genres: number;
    synopsis: number;
    cover: number;
}

type GenesisDataEntry =
    | string
    | number
    | number[]
    | GenesisRootData
    | GenesisChaptersGroup
    | GenesisChapterRef
    | GenesisNovelRef;

interface GenesisDataResponse {
    nodes: Array<{ data: GenesisDataEntry[] }>;
}

/*
  Parses files on https://genesistudio.com
*/

parserFactory.register("genesistudio.com", () => new GenesiStudioParser());

export class GenesiStudioParser extends Parser {
    title = "";
    author = "";
    tags: string[] = [];
    description = "";
    img = "";

    constructor() {
        super();
        this.minimumThrottle = 2000;
    }
    override populateUIImpl() {
        const el = document.getElementById("removeChapterNumberRow");
        if (el) el.hidden = false;
    }

    override async getChapterUrls(dom: Document) {
        const data = (await HttpClient.fetchJson<GenesisDataResponse>(dom.baseURI + "/__data.json"))
            .json;
        const table = data.nodes[2]?.data ?? [];
        const tmpids = (table[0] as GenesisRootData).chapters;
        const chaptersGroup = table[tmpids] as GenesisChaptersGroup;
        const freeids = table[chaptersGroup.free] as number[];
        const paidids = table[chaptersGroup.premium] as number[];

        const mapChapter = (a: number, isIncludeable: boolean): Chapter => {
            const chapterRef = table[a] as GenesisChapterRef;
            const id = String(table[chapterRef.id]);
            const chapterTitle = String(table[chapterRef.chapter_title]);
            const chapterNumber = String(table[chapterRef.chapter_number]);
            return {
                sourceUrl: "https://genesistudio.com/viewer/" + id,
                title: this.userPreferences.removeChapterNumbers.value
                    ? chapterTitle
                    : "Chapter " + chapterNumber + ": " + chapterTitle,
                isIncludeable,
            };
        };

        const chapters = freeids.map((a) => mapChapter(a, true));
        const pchapters = paidids.map((a) => mapChapter(a, false));

        return chapters.concat(pchapters);
    }

    override async loadEpubMetaInfo(dom: Document) {
        const data = (await HttpClient.fetchJson<GenesisDataResponse>(dom.baseURI + "/__data.json"))
            .json;
        const table = data.nodes[2]?.data ?? [];
        const tmpids = table[(table[0] as GenesisRootData).novel] as GenesisNovelRef;
        this.title = String(table[tmpids.novel_title] ?? "");
        this.author = String(table[tmpids.author] ?? "");
        const genreIds = table[tmpids.genres] as number[];
        this.tags = genreIds.map((a) => String(table[a]));
        this.description = String(table[tmpids.synopsis] ?? "");
        this.img = String(table[tmpids.cover] ?? "");
        return;
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractAuthor() {
        return this.author;
    }

    override extractSubject() {
        const tags = this.tags;
        return tags.join(", ");
    }

    override extractDescription() {
        return this.description.trim();
    }

    override findCoverImageUrl() {
        return this.img;
    }

    override async fetchChapter(url: string) {
        const restUrl = this.toRestUrl(url);
        const json = (await HttpClient.fetchJson<GenesisDataResponse>(restUrl)).json;
        return this.buildChapter(json, url);
    }

    toRestUrl(url: string) {
        return url + "/__data.json";
    }

    buildChapter(json: GenesisDataResponse, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const table = json.nodes[2]?.data ?? [];
        const index = (table[0] as GenesisRootData).content;
        const content = util.sanitize(String(table[index] ?? ""));
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }

    override addTitleToContent(webPage: Chapter, content: Element) {
        const doc = webPage.rawDom ?? document;
        const h2 = doc.createElement("h2");
        h2.textContent = (webPage.title ?? "").trim();
        content.prepend(h2);
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }
}
