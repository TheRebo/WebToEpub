import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("novelspread.com", () => new NovelSpreadParser());
//dead url
parserFactory.register("m.novelspread.com", () => new MNovelSpreadParser());

interface NovelSpreadChapterJson {
    path: string;
    chapter_number: number | string;
    chapter_title: string;
    chapter_content: string;
}

interface NovelSpreadChapterResponse {
    data: NovelSpreadChapterJson;
}

export class NovelSpreadParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const chapters = [...dom.querySelectorAll("div.volumeBox a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
        for (let i = 0; i < chapters.length; ++i) {
            const chapter = chapters[i];
            if (chapter != null) {
                chapter.title = `${i + 1}. ${chapter.title}`;
            }
        }
        return chapters;
    }

    override findContent(dom: Document): Element | null {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        return dom.title.split("-")[0];
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const authorLabel = dom.querySelector("div.main-left div.person h4");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "div.novelimg");
    }

    override async fetchChapter(url: string) {
        const restUrl = NovelSpreadParser.extractRestUrl(url);
        const data = (await HttpClient.fetchJson<NovelSpreadChapterResponse>(restUrl)).json.data;
        return NovelSpreadParser.buildChapter(data);
    }

    static extractRestUrl(url: string) {
        // assumes url is like http://hostname/chapter/{title}/c-{chapterNum}-chapterTitle
        const path = new URL(url).pathname.split("/");
        const last = path.length - 1;
        const title = path[last - 1];
        const chapterNum = (path[last] ?? "").split("-")[1] ?? "";
        return `https://api.novelspread.com/api/novel/${title}/chapter/${chapterNum}/content`;
    }

    static buildChapter(json: NovelSpreadChapterJson) {
        const base = "https://www.novelspread.com" + json.path;
        const newDoc = Parser.makeEmptyDocForContent(base);
        const title = newDoc.dom.createElement("h1");
        title.textContent = `${json.chapter_number}. ${json.chapter_title}`;
        newDoc.content.appendChild(title);
        const content = util.sanitize(json.chapter_content);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.info, div.syn")];
    }
}

export class MNovelSpreadParser extends NovelSpreadParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("a")]
            .filter((a) => a.href.includes("/chapter/"))
            .map((a) => util.hyperLinkToChapter(a));
        return chapters;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.book");
    }

    override getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.synopsis div")];
    }
}
