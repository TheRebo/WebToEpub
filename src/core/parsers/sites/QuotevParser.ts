import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("quotev.com", () => new QuotevParser());

export class QuotevParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        let baseUrl = dom.baseURI;
        if (!baseUrl.endsWith("/")) {
            const index = baseUrl.lastIndexOf("/");
            baseUrl = baseUrl.substring(0, index + 1);
        }
        const select = dom.querySelector("div#footer_pages select");
        if (select === null) {
            return this.makeUrlListForSingleChapterStory(dom);
        }
        return [...select.querySelectorAll<HTMLOptionElement>("option")].map((o) =>
            this.optionToChapter(o, baseUrl),
        );
    }

    optionToChapter(option: HTMLOptionElement, baseUrl: string) {
        return {
            sourceUrl: baseUrl + (option.getAttribute("value") ?? ""),
            title: option.textContent ?? "",
        };
    }

    makeUrlListForSingleChapterStory(dom: Document) {
        const title = this.extractTitleImpl(dom)?.textContent?.trim() ?? "";
        return [
            {
                sourceUrl: dom.baseURI,
                title: title,
            },
        ];
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#quizResArea");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div#quizHeaderTitle h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.quizAuthorList a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div#quizResArea");
    }
}
