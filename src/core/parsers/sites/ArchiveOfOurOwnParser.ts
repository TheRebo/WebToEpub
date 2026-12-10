import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("archiveofourown.org", () => new ArchiveOfOurOwnParser());

export class ArchiveOfOurOwnParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const isSeries = dom.baseURI.includes("/series/");
        if (isSeries) {
            let chapters: Chapter[] = [];
            const works = [...dom.querySelectorAll("ul.series.work > li")];
            for (const work of works) {
                const partialList = await this.processWorkElement(work);
                chapterUrlsUI.showTocProgress(partialList);
                chapters = chapters.concat(partialList);
            }
            return chapters;
        }

        const baseUrl = this.getBaseUrl(dom);
        const chaptersElement = dom.querySelector("li.chapter");
        if (chaptersElement === null) {
            return this.singleChapterStory(baseUrl, dom);
        } else {
            const chaptersLink = dom.querySelector<HTMLAnchorElement>("ul#chapter_index a");
            let chaptersUrl: string;
            if (chaptersLink === null) {
                // Entire Work view has chapters but no chapter-index link.
                const workMatch = new URL(baseUrl).pathname.match(/\/works\/(\d+)(?:\/|$)/);
                if (workMatch === null) {
                    return this.singleChapterStory(baseUrl, dom);
                }
                chaptersUrl = new URL(`/works/${workMatch[1]}/navigate`, baseUrl).href;
            } else {
                chaptersUrl = chaptersLink.href;
            }
            return this.fetchChapterUrls(chaptersUrl);
        }
    }

    async processWorkElement(work: Element) {
        const chaptersLink = work.querySelector<HTMLAnchorElement>("dd.chapters a");
        return chaptersLink === null
            ? this.processSingleChapterWork(work)
            : this.processMultiChapterWork(chaptersLink);
    }

    async processSingleChapterWork(work: Element) {
        const link = work.querySelector<HTMLAnchorElement>("h4.heading a");
        return link === null ? [] : [this.linkToTocEntry(link)];
    }

    async processMultiChapterWork(chaptersLink: HTMLAnchorElement) {
        const url = this.linkToTocUrl(chaptersLink);
        return this.fetchChapterUrls(url);
    }

    async fetchChapterUrls(url: string) {
        const dom = (await HttpClient.wrapFetch(url)).responseXML;
        return [...dom.querySelectorAll<HTMLAnchorElement>("ol.chapter a")].map((link) =>
            this.linkToTocEntry(link),
        );
    }

    linkToTocEntry(link: HTMLAnchorElement) {
        return {
            sourceUrl: this.setViewAdultFlag(link.href),
            title: link.textContent,
        };
    }

    setViewAdultFlag(url: string) {
        const parsedUrl = new URL(url);
        parsedUrl.searchParams.set("view_adult", "true");
        // A reader's "Show full work by default" preference must not make
        // every requested chapter return the full story.
        parsedUrl.searchParams.set("view_full_work", "false");
        return parsedUrl.href;
    }

    linkToTocUrl(link: HTMLAnchorElement) {
        const index = link.href.indexOf("/chapters/");
        return link.href.substring(0, index) + "/navigate";
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        return dom.querySelector("div#chapters");
    }

    override populateUIImpl() {
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2.heading");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector<HTMLElement>("a[rel='author']")?.innerText;
        return author ?? super.extractAuthor(dom);
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("meta[name='language']")?.getAttribute("content") ?? null;
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll(".meta .tags a")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.summary blockquote")?.textContent.trim();
    }

    override findChapterTitle(dom: Document) {
        const contentHasTitle = dom.querySelector("h3.title");
        return contentHasTitle ? null : dom.querySelector("h2.heading");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        this.tagAuthorNotes(element.querySelectorAll(".notes"));
        if (this.userPreferences.removeAuthorNotes.value) {
            const notes = [...element.querySelectorAll(".chapter.preface.group")];
            const title = element.querySelector("h3.title");
            if (notes[0] && title !== null) {
                notes[0].replaceWith(title);
            }
            util.removeElements(notes.slice(1));
        }

        util.removeChildElementsMatchingSelector(element, "h3.landmark.heading");
        super.removeUnwantedElementsFromContentElement(element);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("dl.meta, div.summary, .notes.module")];
    }
}
