import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("novelangel.com", () => new NovelAngelParser());

interface NovelAngelChapterSummary {
    chapterNo: number | string;
    title: string;
    coinCost?: number | boolean;
}

interface NovelAngelBook {
    _id: string;
    slug: string;
    title: string;
    author?: string;
    tags?: string[];
    description?: string;
    bookImage?: string;
    chapters: NovelAngelChapterSummary[];
}

interface NovelAngelBookResponse {
    data: NovelAngelBook;
}

interface NovelAngelChapterResponse {
    data: {
        chapter: {
            title: string;
            content: string | null;
        };
    };
}

export class NovelAngelParser extends Parser {
    bookJson: NovelAngelBook | null = null;

    constructor() {
        super();
        this.minimumThrottle = 2000;
    }

    static apiOrigin() {
        return "https://api.novelangel.com/api/v1/books";
    }

    static slugFromUrl(url: string) {
        const segments = new URL(url).pathname.split("/").filter((s) => s !== "");
        const index = segments.indexOf("book");
        return segments[index + 1];
    }

    async ensureBookJson(url: string): Promise<NovelAngelBook> {
        const slug = NovelAngelParser.slugFromUrl(url);
        if (this.bookJson == null || this.bookJson.slug !== slug) {
            this.bookJson = (
                await HttpClient.fetchJson<NovelAngelBookResponse>(
                    `${NovelAngelParser.apiOrigin()}/${slug}`,
                )
            ).json.data;
        }
        return this.bookJson;
    }

    override async getChapterUrls(dom: Document) {
        const book = await this.ensureBookJson(dom.baseURI);
        const bookUrl = new URL(dom.baseURI);
        const baseChapterUrl = `${bookUrl.origin}/book/${book.slug}/chapter/`;
        return book.chapters.map((c) => ({
            sourceUrl: baseChapterUrl + c.chapterNo,
            title: `${c.chapterNo}. ${c.title}`,
            isIncludeable: !c.coinCost,
        }));
    }

    override async loadEpubMetaInfo(dom: Document) {
        await this.ensureBookJson(dom.baseURI);
    }

    override extractTitleImpl() {
        return this.bookJson?.title;
    }

    override extractAuthor(dom: Document) {
        return this.bookJson?.author ?? super.extractAuthor(dom);
    }

    override extractSubject() {
        return this.bookJson?.tags?.join(", ") ?? "";
    }

    override extractDescription() {
        return this.bookJson?.description?.trim() ?? "";
    }

    override findCoverImageUrl(): string | null {
        return this.bookJson?.bookImage ?? null;
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override async fetchChapter(url: string) {
        const book = await this.ensureBookJson(url);
        const chapterNo = url.split("/").pop();
        const json = (
            await HttpClient.fetchJson<NovelAngelChapterResponse>(
                `${NovelAngelParser.apiOrigin()}/${book._id}/chapters/${chapterNo}`,
            )
        ).json;
        return this.buildChapter(json, url);
    }

    buildChapter(json: NovelAngelChapterResponse, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = json.data.chapter.title;
        newDoc.content.appendChild(title);
        if (json.data.chapter.content == null) {
            const locked = newDoc.dom.createElement("p");
            locked.textContent =
                "[This chapter requires coins to unlock and could not be downloaded.]";
            newDoc.content.appendChild(locked);
            return newDoc.dom;
        }
        const content = util.sanitize(json.data.chapter.content);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
