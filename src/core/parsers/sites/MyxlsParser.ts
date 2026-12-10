import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("myxls.net", () => new MyxlsParser());

export class MyxlsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const rows = dom.querySelector("div#list dl")?.children ?? [];
        const links: HTMLAnchorElement[] = [];
        let count = 0;
        for (const row of rows) {
            const tag = row.tagName.toLowerCase();
            if (tag === "dt") {
                ++count;
            }
            if (tag === "dd" && count === 2) {
                const link = row.querySelector("a");
                if (link) {
                    links.push(link);
                }
            }
        }
        return links.map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".bookname h1")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#fmimg");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#intro")];
    }
}
