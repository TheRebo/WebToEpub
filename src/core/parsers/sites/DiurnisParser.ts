import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("diurnis.com", () => new DiurnisParser());

export class DiurnisParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocPage1chapters = this.extractPartialChapterList(dom);
        const urlsOfTocPages = this.getUrlsOfTocPages(dom);
        return (
            await this.getChaptersFromAllTocPages(
                tocPage1chapters,
                this.extractPartialChapterList,
                urlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    getUrlsOfTocPages(dom: Document) {
        const baseUrl = dom.baseURI;
        const max = this.extractMaxToc(dom);
        const tocUrls = [];
        for (let i = 2; i <= max; ++i) {
            tocUrls.push(`${baseUrl}?page=${i}`);
        }
        return tocUrls;
    }

    extractMaxToc(dom: Document) {
        const buttons = [...dom.querySelectorAll("main div.justify-center button")];
        return buttons.length < 4 ? 1 : parseInt(buttons[buttons.length - 2]?.textContent ?? "");
    }

    extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector("table");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "main picture");
    }

    override async fetchChapter(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        return this.buildChapter(dom, url);
    }

    buildChapter(dom: Document, url: string) {
        const newDoc = Parser.makeEmptyDocForContent(url);
        const title = newDoc.dom.createElement("h1");
        title.textContent = dom.querySelector("h1")?.textContent ?? "";
        newDoc.content.appendChild(title);
        const text = (dom.querySelector("p.break-words")?.textContent ?? "")
            .replace(/\n\n/g, "\n")
            .split("\n");
        for (const element of text) {
            const pnode = newDoc.dom.createElement("p");
            pnode.textContent = element;
            newDoc.content.appendChild(pnode);
        }
        return newDoc.dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".pb-4")];
    }
}
