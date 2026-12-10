import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("hostednovel.com", () => new HostednovelParser());

export class HostednovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const urlsOfTocPages = this.extractTocPageUrls(dom);
        const chapters = this.extractPartialChapterList(dom);
        return (
            await this.getChaptersFromAllTocPages(
                chapters,
                this.extractPartialChapterList,
                urlsOfTocPages,
                chapterUrlsUI,
            )
        ).concat(this.chapterUrlsOnPage(dom));
    }

    extractTocPageUrls(dom: Document) {
        const pagination = dom.querySelector("nav[aria-label='Pagination']");
        if (pagination === null) {
            return [];
        }
        const urls = [];
        const lastLink = [...pagination.querySelectorAll("a")].pop();
        if (lastLink) {
            const url = new URL(lastLink.href);
            const maxPage = parseInt(url.searchParams.get("page") ?? "");
            for (let i = 2; i <= maxPage; ++i) {
                url.searchParams.set("page", String(i));
                urls.push(url.href);
            }
        }
        return urls;
    }

    extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("li.flow-root.my-1 a")].map((a) => ({
            sourceUrl: a.href,
            title: HostednovelParser.formatTitle(a),
        }));
    }

    static formatTitle(link: Element) {
        const div = link.querySelector("div");
        if (!div) return "";
        util.removeChildElementsMatchingSelector(div, "span, p");
        return (div.textContent ?? "").trim();
    }

    chapterUrlsOnPage(dom: Document) {
        return [...dom.querySelectorAll(".chaptergroup a:not([rel])")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.fontchanger");
    }

    override populateUIImpl() {
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
    }

    override extractTitleImpl(dom: Document) {
        const link = dom.querySelector("h1");
        if (link) {
            util.removeChildElementsMatchingSelector(link, "a");
        }
        return link;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        this.tagAuthorNotesBySelector(element, "div.bg-light-200");
        util.removeChildElementsMatchingSelector(element, "div.adbox");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1 span.fontchanger");
    }

    override findCoverImageUrl() {
        // CDN blocks attempt to fetch cover image
        return null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".prose")];
    }
}
