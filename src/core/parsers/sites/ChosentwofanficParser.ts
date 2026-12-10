import { Parser } from "../parser";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("chosentwofanfic.com", () => new ChosentwofanficParser());

export class ChosentwofanficParser extends Parser {
    title: string = "";
    author: string = "";
    description: string = "";
    img: string | null = null;
    ChacheChapterTitle: Map<string, string>;

    constructor() {
        super();
        this.ChacheChapterTitle = new Map<string, string>();
    }

    override async getChapterUrls(dom: Document) {
        const urlparams = new URL(dom.baseURI).searchParams;
        const bookid = urlparams.get("sid");
        const tocHtml = (
            await HttpClient.wrapFetch(
                "https://chosentwofanfic.com/viewstory.php?sid=" + bookid + "&index=1",
            )
        ).responseXML;
        const chapters = [...tocHtml.querySelectorAll<HTMLAnchorElement>("#output a")].filter((a) =>
            a.href.includes("viewstory.php?sid=" + bookid + "&"),
        );
        const ret = chapters.map((a) => ({
            sourceUrl: a.href,
            title: a.textContent ?? "",
        }));
        return ret;
    }

    override async loadEpubMetaInfo(dom: Document) {
        const urlparams = new URL(dom.baseURI).searchParams;
        const bookid = urlparams.get("sid");
        const bookinfo = (
            await HttpClient.wrapFetch(
                "https://chosentwofanfic.com/viewstory.php?sid=" + bookid + "&index=1",
            )
        ).responseXML;
        const pagetitle = [...bookinfo.querySelectorAll("#pagetitle a")].filter(
            (a) => a.textContent !== "",
        );
        this.title = pagetitle[0]?.textContent ?? "";
        this.author = pagetitle[1]?.textContent ?? "";
        this.description = bookinfo.querySelectorAll("#output .content p")[0]?.textContent ?? "";
        this.img = dom.querySelector<HTMLImageElement>("#pagetitle img")?.src ?? null;
        return;
    }

    override extractTitleImpl() {
        return this.title;
    }

    override extractAuthor() {
        return this.author;
    }

    override extractDescription() {
        return this.description.trim();
    }

    override findCoverImageUrl() {
        return this.img;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#output div.content")];
    }

    override findContent(dom: Document) {
        return dom.querySelector("#story");
    }

    override findChapterTitle(dom: Document) {
        const tmptitle = this.ChacheChapterTitle.get(dom.baseURI);
        return tmptitle;
    }

    override preprocessRawDom() {
        if (this.ChacheChapterTitle.size === 0) {
            const pagesToFetch = [...this.state.webPages.values()].filter(
                (c) => c.isIncludeable !== false,
            );
            pagesToFetch.forEach((a) => this.ChacheChapterTitle.set(a.sourceUrl, a.title ?? ""));
        }
    }
}
