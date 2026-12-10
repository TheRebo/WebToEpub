import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("ncode.syosetu.com", () => new SyosetuParser());
parserFactory.register("novel18.syosetu.com", () => new SyosetuParser());

export class SyosetuParser extends Parser {
    infoPageDom: Document | null = null;

    constructor() {
        super();
        this.infoPageDom = null;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return this.getChapterUrlsFromMultipleTocPages(
            dom,
            this.extractPartialChapterList,
            this.getUrlsOfTocPages,
            chapterUrlsUI,
        );
    }

    getUrlsOfTocPages(dom: Document) {
        const lastPage = dom.querySelector<HTMLAnchorElement>("a.c-pager__item--last");
        const urls = [];
        if (lastPage) {
            const lastPageNumber = parseInt(lastPage.href.split("?p=")[1] ?? "");
            const baseUrl = lastPage.href.substring(0, lastPage.href.lastIndexOf("?p="));
            for (let i = 2; i <= lastPageNumber; i++) {
                urls.push(`${baseUrl}?p=${i}`);
            }
        }
        return urls;
    }

    extractPartialChapterList(dom: Document) {
        const chapterList = dom.querySelector("div.index_box") || dom.querySelector("div.p-eplist");
        if (!chapterList) {
            return [];
        }
        const chapters = [];
        let arcTitle = null;
        for (const element of chapterList.querySelectorAll(".p-eplist__chapter-title, a")) {
            if (element.classList?.contains("p-eplist__chapter-title")) {
                arcTitle = (element.textContent ?? "").trim();
                continue;
            }
            const chapter = util.hyperLinkToChapter(element);
            if (arcTitle) {
                chapter.newArc = arcTitle;
                arcTitle = null;
            }
            chapters.push(chapter);
        }
        return chapters;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.p-novel__body");
    }

    override preprocessRawDom(dom: Document) {
        const content = this.findContent(dom);
        if (content) {
            this.tagAuthorNotesBySelector(
                content,
                "div.p-novel__text--preface, div.p-novel__text--afterword",
            );
        }
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".p-novel__title");
    }

    override extractAuthor(dom: Document) {
        const authorDiv = dom.querySelector("div.p-novel__author");
        if (authorDiv) {
            const authorText = (authorDiv.textContent ?? "").trim().replace(/^作者：/, "");
            return authorDiv.querySelector("a")?.textContent?.trim() || authorText;
        }
        return super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        const element = dom.querySelector(".p-novel__title");
        return element === null ? null : element.textContent;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("h1.p-novel__title, #novel_ex")];
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".p-novel__summary")?.textContent?.trim();
    }
}
