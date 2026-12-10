import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("exiledrebelsscanlations.com", () => new ExiledrebelsscanlationsParser());

export class ExiledrebelsscanlationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("div.lcp_catlist a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#wtr-content") || dom.querySelector("div.entry-content");
    }

    override populateUIImpl() {
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".entry-title");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "article");
    }

    override preprocessRawDom(webPageDom: Document) {
        if (!this.userPreferences.removeAuthorNotes.value) {
            const notes = [
                ...webPageDom.querySelectorAll(
                    "div.easy-footnote-title, ol.easy-footnotes-wrapper",
                ),
            ];
            const content = this.findContent(webPageDom);
            this.tagAuthorNotes(notes);
            if (content) {
                for (const e of notes) {
                    content.appendChild(e);
                }
            }
        }
    }
}
