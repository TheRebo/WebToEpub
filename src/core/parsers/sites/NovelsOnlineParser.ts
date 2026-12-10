import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("novelsonline.net", () => new NovelsOnlineParser());
parserFactory.register("novelsonline.org", () => new NovelsOnlineParser());

export class NovelsOnlineParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>(".chapter-chs a")].map((link) =>
            this.linkToChapter(link),
        );
    }

    linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.textContent,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#contentall");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel-cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const node = dom.querySelector(".novel-right .novel-detail-body");
        return node === null ? [] : [node];
    }

    override extractAuthor(dom: Document) {
        const detailOptionEls = dom.querySelectorAll(
            "div.novel-left > div.novel-details > div.novel-detail-item",
        );
        if (detailOptionEls) {
            for (const el of detailOptionEls) {
                if (el.textContent.includes("Author(s)")) {
                    const author = el.textContent.replace("Author(s)", "").trim();
                    if (author !== "" && author !== "N/A") {
                        return author;
                    }
                }
            }
        }

        return "<unknown>";
    }
}
