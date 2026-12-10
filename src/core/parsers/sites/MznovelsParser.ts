import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("mznovels.com", () => new MznovelsParser());

export class MznovelsParser extends Parser {
    constructor() {
        super();
    }

    override populateUIImpl() {
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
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
        const urls: string[] = [];
        const pagination = dom.querySelector(".pagination");
        const firstLink = pagination?.querySelector<HTMLAnchorElement>("a");
        if (pagination && firstLink) {
            const url = new URL(firstLink.href);
            const maxPage = this.maxTocPage(pagination);
            for (let i = 2; i <= maxPage; i++) {
                url.searchParams.set("page", String(i));
                urls.push(url.href);
            }
        }
        return urls;
    }

    maxTocPage(pagination: Element) {
        const offsets = [...pagination.querySelectorAll<HTMLAnchorElement>("a")]
            .map((item) => new URL(item.href).searchParams.get("page"))
            .filter((item): item is string => item !== null)
            .map((item) => parseInt(item));
        return 0 < offsets.length ? Math.max(...offsets) : 0;
    }

    extractPartialChapterList(dom: Document) {
        const menu = dom.querySelector(".chapter-list");
        return util.hyperlinksToChapterList(menu);
    }

    override findContent(dom: Document) {
        return dom.querySelector(".chapter-content");
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        if (!this.userPreferences.removeAuthorNotes.value) {
            const note = webPageDom.querySelector("div.author_note");
            if (note && content) {
                util.removeChildElementsMatchingSelector(note, ".author_note_avatar > img");
                for (const pre of [...note.querySelectorAll(".note_content")]) {
                    util.convertPreTagToPTags(webPageDom, pre, "\n");
                }
                content.appendChild(note);
            }
        }
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".novel-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".novel-author a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".novel-image-container");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".novel-summary")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "button");
        return node;
    }
}
