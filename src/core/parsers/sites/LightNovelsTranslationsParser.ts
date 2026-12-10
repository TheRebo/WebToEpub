import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("lightnovelstranslations.com", () => new LightNovelsTranslationsParser());

export class LightNovelsTranslationsParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("li.chapter-item a")].map((a) =>
            util.hyperLinkToChapter(a),
        );
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.text_story");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.novel_title h3");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel_info");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel_text")];
    }

    override extractAuthor(dom: Document) {
        const authorEl = dom.querySelector("div.novel_detail_info > ul > li:nth-child(1)");
        if (authorEl) {
            return authorEl.textContent.replace("Author: ", "");
        }

        return "<unknown>";
    }
}
