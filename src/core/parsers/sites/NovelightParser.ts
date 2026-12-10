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

interface NovelightAjaxChapterResponse {
    html: string;
}

interface NovelightReadChapterResponse {
    content: string;
    class: string;
}

interface NovelightSiteIds {
    book_id: string;
    csrf: string;
}

parserFactory.register("novelight.net", () => new NovelightParser());

export class NovelightParser extends Parser {
    ChacheChapterTitle: Map<string, string>;

    constructor() {
        super();
        this.ChacheChapterTitle = new Map();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const SiteIds = this.getSiteIds(dom);
        let pageCount = 1;
        let Chapterjsons: NovelightAjaxChapterResponse;
        let chapters: Chapter[] = [];
        let partialList: ChapterLink[];
        const header = { "X-Requested-With": "XMLHttpRequest" };
        const options = {
            headers: header,
        };
        let oldChapterjsonHtml = "";
        for (let i = 1; i <= pageCount; i++) {
            await this.rateLimitDelay();
            const requrl =
                "https://novelight.net/book/ajax/chapter-pagination?csrfmiddlewaretoken=" +
                SiteIds.csrf +
                "&book_id=" +
                SiteIds.book_id +
                "&page=" +
                i;
            Chapterjsons = (
                await HttpClient.fetchJson<NovelightAjaxChapterResponse>(requrl, options)
            ).json;
            if (oldChapterjsonHtml === Chapterjsons.html) {
                break;
            }
            oldChapterjsonHtml = Chapterjsons.html;
            pageCount++;
            partialList = this.chaptersFromJson(Chapterjsons, requrl);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters.reverse();
    }

    getSiteIds(dom: Document): NovelightSiteIds {
        const startString = "const CONTENT_TYPE";
        const scriptElement =
            [...dom.querySelectorAll("script")].filter((s) =>
                (s.textContent ?? "").includes(startString),
            )[0]?.textContent ?? "";
        const ret: NovelightSiteIds = { book_id: "", csrf: "" };
        let regex = new RegExp("const OBJECT_BY_COMMENT = [0-9]+");
        ret.book_id = scriptElement.match(regex)?.[0].slice(26) ?? "";
        regex = new RegExp('window\\.CSRF_TOKEN = ".*?"');
        ret.csrf = scriptElement.match(regex)?.[0].slice(21, -1) ?? "";
        return ret;
    }

    chaptersFromJson(json: NovelightAjaxChapterResponse, url: string): ChapterLink[] {
        //without this the href links have as baseurl the extension
        const newDoc = Parser.makeEmptyDocForContent(url);
        const content = util.sanitize(json.html);
        util.moveChildElements(content.body, newDoc.content);
        const chapters = [...newDoc.dom.querySelectorAll("a")].map((a) => ({
            sourceUrl: a.href,
            title: (a.querySelector(".title")?.textContent ?? "").replaceAll("\n", "").trim(),
            isIncludeable: a.querySelector(".cost")?.textContent == null,
        }));
        return chapters;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".header-manga h1");
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".tags a")];
        return tags.map((e) => (e.textContent ?? "").trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".text-info")?.textContent?.trim();
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>(".poster img")?.src ?? null;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override async fetchChapter(url: string) {
        if (this.ChacheChapterTitle.size === 0) {
            const pagesToFetch = [...this.state.webPages.values()].filter(
                (c) => c.isIncludeable !== false,
            );
            pagesToFetch.map((a) => this.ChacheChapterTitle.set(a.sourceUrl, a.title ?? ""));
        }
        const restUrl = this.toRestUrl(url);
        const header = { "X-Requested-With": "XMLHttpRequest" };
        const options = {
            headers: header,
        };
        const json = (await HttpClient.fetchJson<NovelightReadChapterResponse>(restUrl, options))
            .json;
        return this.buildChapter(json, url);
    }

    toRestUrl(url: string) {
        const leaves = url.split("/");
        const chapternumber = leaves[leaves.length - 1];
        return "https://novelight.net/book/ajax/read-chapter/" + chapternumber;
    }

    buildChapter(json: NovelightReadChapterResponse, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = this.ChacheChapterTitle.get(url) ?? "";
        newDoc.content.appendChild(title);
        const content = util.sanitize(json.content);
        for (const n of [...content.body.querySelectorAll("." + json.class + " div")]) {
            const br = newDoc.dom.createElement("br");
            newDoc.content.appendChild(n);
            newDoc.content.appendChild(br);
        }
        return newDoc.dom;
    }
}
