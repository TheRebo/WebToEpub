import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("shubaowb.com", () => new ShubaowbParser());

export class ShubaowbParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const urlsOfTocPages = this.getUrlsOfTocPages(dom);
        return await this.getChaptersFromAllTocPages(
            [],
            this.chaptersFromDom,
            urlsOfTocPages,
            chapterUrlsUI,
        );
    }

    chaptersFromDom(dom: Document) {
        return [...dom.querySelectorAll(".book_last dd a")].map((a) => util.hyperLinkToChapter(a));
    }

    getUrlsOfTocPages(dom: Document) {
        const optionToUrl = (o: HTMLOptionElement) => {
            let v = o.value;
            if (!v.startsWith("/novel")) {
                v = "/novel" + v;
            }
            return "https://shubaowb.com" + v;
        };

        const listpage = dom.querySelector(".listpage");
        if (listpage === null) {
            return [];
        }
        return [...listpage.querySelectorAll("option")].map(optionToUrl);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#chaptercontent");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("span.title1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("span.title1");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".book_about")];
    }
}
