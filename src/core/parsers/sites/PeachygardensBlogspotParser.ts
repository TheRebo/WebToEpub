import {
    Parser,
    NULL_TOC_PROGRESS,
    type TocProgress,
    type Chapter,
    type ChapterLink,
} from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface BlogspotLink {
    href: string;
    title: string;
}

interface BlogspotEntry {
    link: BlogspotLink[];
    content: { $t: string };
}

interface BlogspotFeedJson {
    feed: {
        openSearch$totalResults: { $t: number };
        entry: BlogspotEntry[];
    };
}

parserFactory.register("peachygardens.blogspot.com", () => new PeachygardensBlogspotParser());

export class PeachygardensBlogspotParser extends Parser {
    ChacheChapterContent: Map<string, [string, string]>;

    constructor() {
        super();
        this.ChacheChapterContent = new Map();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        //doing this allows me to get the book id from an script element
        dom = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
        const regex = new RegExp("clwd.run.'.+'.;");
        const script = [...dom.scripts].map((a) => a.innerHTML);
        const matchedScript = script.filter((a) => a.match(regex))[0];
        let Bookid = matchedScript?.match(regex)?.[0] ?? "";
        Bookid = Bookid.slice(10, Bookid.length - 3);

        let pageCount = 2;
        let Chapterjsons: BlogspotFeedJson;
        let chapters: Chapter[] = [];
        let partialList: ChapterLink[];
        for (let i = 1; i < pageCount; i = i + 50) {
            await this.rateLimitDelay();
            Chapterjsons = (
                await HttpClient.fetchJson<BlogspotFeedJson>(
                    "https://peachygardens.blogspot.com/feeds/posts/default/-/" +
                        Bookid +
                        "?alt=json&start-index=" +
                        i +
                        "&max-results=50",
                )
            ).json;
            partialList = this.chaptersFromJson(Chapterjsons);
            this.chacheChapter(Chapterjsons);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
            if (i === 1) {
                pageCount = Chapterjsons.feed.openSearch$totalResults.$t;
            }
        }
        chapters = chapters.filter((a) => a.sourceUrl !== dom.baseURI);
        return chapters.reverse();
    }

    chaptersFromJson(json: BlogspotFeedJson): ChapterLink[] {
        return json.feed.entry.map((a) => ({
            sourceUrl: a.link[2]?.href ?? "",
            title: a.link[2]?.title ?? "",
        }));
    }

    chacheChapter(json: BlogspotFeedJson) {
        json.feed.entry.forEach((a) => {
            const link = a.link[2];
            if (link) {
                this.ChacheChapterContent.set(link.href, [link.title, a.content.$t]);
            }
        });
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override findCoverImageUrl(dom: Document) {
        const coverImage = dom.querySelector("header");
        return coverImage?.querySelector("img")?.src ?? null;
    }

    override async fetchChapter(url: string) {
        return this.buildChapter(this.ChacheChapterContent.get(url) ?? ["", ""], url);
    }

    buildChapter(json: [string, string], url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json[0];
        newDoc.content.appendChild(title);
        const content = util.sanitize(json[1]);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
