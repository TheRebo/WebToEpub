import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("storyseedling.com", () => new StorySeedlingParser());

export class StorySeedlingParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 5000;
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("main .grid.w-full a")].map((link) =>
            this.linkToChapter(link),
        );
    }

    linkToChapter(link: HTMLAnchorElement) {
        const title = link.querySelector(".truncate")?.textContent ?? "";
        return {
            sourceUrl: link.href,
            title: title,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.prose .mb-4") || dom.querySelector("#chapter-content");
    }

    override populateUIImpl() {
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
    }

    override preprocessRawDom(webPageDom: Document) {
        const notes = webPageDom.querySelector("div.prose .mb-4:nth-of-type(2)");
        if (notes != null && !this.userPreferences.removeAuthorNotes.value) {
            this.tagAuthorNotes([notes]);
            this.findContent(webPageDom)?.appendChild(notes);
        }
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.leading-7 a");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".truncate");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div[x-data='']");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.order-2.mb-4")];
    }
}
