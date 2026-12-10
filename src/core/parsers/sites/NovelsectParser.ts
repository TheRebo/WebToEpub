import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

interface NovelsectChapterSummary {
    slug: string;
    title: string;
}

interface NovelsectChapterListResponse {
    chapters: NovelsectChapterSummary[];
}

interface NovelsectNovelInfo {
    id: string | number;
    chapter_count: number;
}

interface NovelsectChapterData {
    title: string;
    content: string;
}

interface NovelsectSingleChapterResponse {
    chapter: NovelsectChapterData;
}

parserFactory.register("novelsect.com", () => new NovelsectParser());

export class NovelsectParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const menu = dom.querySelector("ul.scrollbar-medium");
        let chapters = util.hyperlinksToChapterList(menu);
        chapterUrlsUI.showTocProgress(chapters);

        const novelSlug = this.getNovelSlug(dom.baseURI) ?? "";
        const urlsOfTocPages = await this.getUrlsOfTocPages(novelSlug);
        for (const url of urlsOfTocPages) {
            await this.rateLimitDelay();
            const json = (await HttpClient.fetchJson<NovelsectChapterListResponse>(url)).json;
            const partialList = this.extractPartialChapterList(novelSlug, json.chapters);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
        }
        return chapters;
    }

    async getUrlsOfTocPages(novelSlug: string) {
        const info = await this.getNovelIdAndChapterCount(novelSlug);
        const tocUrls: string[] = [];
        const maxPage = Math.ceil(info.chapter_count / 100);
        for (let i = 2; i <= maxPage; ++i) {
            tocUrls.push(
                `https://novelsect.com/api/fetchchapterlistbyindex?novelId=${info.id}&page=${i}`,
            );
        }
        return tocUrls;
    }

    getNovelSlug(url: string) {
        const path = url.split("/");
        return path[path.length - 1];
    }

    async getNovelIdAndChapterCount(novelSlug: string) {
        const body = JSON.stringify({ slug: novelSlug });
        const options = this.makeOptions(body);
        const novelRestUrl = "https://novelsect.com/api/fetchsinglenovel";
        return (await HttpClient.fetchJson<NovelsectNovelInfo>(novelRestUrl, options)).json;
    }

    extractPartialChapterList(novelSlug: string, json: NovelsectChapterSummary[]) {
        return json.map((c) => ({
            sourceUrl: `https://novelsect.com/novel/${novelSlug}/${c.slug}`,
            title: c.title,
            newArc: null as unknown,
        }));
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.text-2xl");
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector("img")?.src ?? null;
    }

    override async fetchChapter(url: string) {
        const chapterRestUrl = "https://novelsect.com/api/singlechapter";
        const options = this.makeOptions(this.makeJsonBody(url));
        const json = (
            await HttpClient.fetchJson<NovelsectSingleChapterResponse>(chapterRestUrl, options)
        ).json;
        return this.jsonToHtml(json.chapter);
    }

    makeOptions(body: string) {
        return {
            method: "POST",
            credentials: "include" as const,
            headers: {
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            body: body,
        };
    }

    makeJsonBody(url: string) {
        const path = url.split("/");
        return JSON.stringify({
            chapterSlug: path[path.length - 1],
            novelSlug: path[path.length - 2],
        });
    }

    jsonToHtml(json: NovelsectChapterData) {
        const newDoc = Parser.makeEmptyDocForContent();
        this.appendElement(newDoc, "h1", json.title);
        const paragraphs = json.content
            .replace(/<p>/g, "")
            .replace(/<\/p>/g, "")
            .split("\n\n")
            .filter((p) => !util.isNullOrEmpty(p));
        for (const text of paragraphs) {
            this.appendElement(newDoc, "p", text);
        }
        return newDoc.dom;
    }

    appendElement(newDoc: { dom: Document; content: Element }, tag: string, text: string) {
        const element = newDoc.dom.createElement(tag);
        element.textContent = text;
        newDoc.content.appendChild(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const synopsis = dom.querySelector(".overflow-y-scroll");
        return synopsis === null ? [] : [synopsis];
    }
}
