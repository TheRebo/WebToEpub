import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("mtled-novels.com", () => new MtledNovelsParser());

export class MtledNovelsParser extends Parser {
    constructor() {
        super();
    }

    override populateUIImpl() {
        const el = document.getElementById("removeOriginalRow");
        if (el) el.hidden = false;
    }

    override getChapterUrls(dom: Document) {
        const chapters = [...dom.querySelectorAll("div.card__body a:not(.list-group-item)")].map(
            (a) => util.hyperLinkToChapter(a),
        );
        return Promise.resolve(chapters);
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.text_content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        if (this.userPreferences.removeOriginal.value) {
            util.removeChildElementsMatchingSelector(content, "div[id='raw']");
        }
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.profile__img");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.profile__info")];
    }
}
