import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("ruvers.ru", () => new RuversParser());

interface RuversChapter {
    id: number;
    book_slug: string;
    full_name: string;
    is_free: boolean;
}

interface RuversChaptersResponse {
    data: RuversChapter[];
}

export class RuversParser extends Parser {
    ChacheChapterTitle: Map<string, string>;

    constructor() {
        super();
        this.ChacheChapterTitle = new Map();
    }

    override async getChapterUrls(dom: Document) {
        const tocHtml = (await HttpClient.wrapFetch(dom.baseURI)).responseXML;
        const idcontainer = tocHtml.querySelector("books-chapters-list");
        if (!idcontainer) return [];
        const regex = /book-id="[0-9]+"/;
        const id = idcontainer.outerHTML.match(regex)?.[0]?.slice(9, -1) ?? "";
        const bookinfo = (
            await HttpClient.fetchJson<RuversChaptersResponse>(
                "https://ruvers.ru/api/books/" + id + "/chapters/all",
            )
        ).json;
        return bookinfo.data.map((a) => ({
            sourceUrl: "https://ruvers.ru/" + a.book_slug + "/" + a.id,
            title: a.full_name,
            isIncludeable: a.is_free === true,
        }));
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>(".book_inner img")?.src ?? null;
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.book_description")?.textContent?.trim() ?? "";
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [
            ...dom.querySelectorAll("div.book_inner, div.book_description, div.book_information"),
        ];
    }

    fixUnicodeString(wronglyEscaped: string) {
        return wronglyEscaped.replace(/\\u([\da-fA-F]{4})/g, (_match: string, hex: string) => {
            return String.fromCharCode(parseInt(hex, 16));
        });
    }

    override async fetchChapter(url: string) {
        if (this.ChacheChapterTitle.size === 0) {
            const pagesToFetch = [...this.state.webPages.values()].filter(
                (c) => c.isIncludeable !== false,
            );
            pagesToFetch.map((a) => this.ChacheChapterTitle.set(a.sourceUrl, a.title ?? ""));
        }
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        const textcontainer = dom.querySelector("books-chapters-text-component");
        const regex = /text=".*?"/;
        let text = textcontainer?.outerHTML.match(regex)?.[0]?.slice(12, -7) ?? "";
        text = text.replaceAll("\\/", "/");
        text = this.fixUnicodeString(text);
        return this.buildChapter(text, url);
    }

    buildChapter(chapcontent: string, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = this.ChacheChapterTitle.get(url) ?? "";
        newDoc.content.appendChild(title);
        const content = util.sanitize(chapcontent);
        util.moveChildElements(content.body, newDoc.content);
        return newDoc.dom;
    }
}
