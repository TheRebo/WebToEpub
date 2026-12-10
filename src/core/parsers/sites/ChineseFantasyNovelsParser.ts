import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("m.chinesefantasynovels.com", () => new ChineseFantasyNovelsParser());

export class ChineseFantasyNovelsParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const menu = dom.querySelector("dl.chapterlist");
        return Promise.resolve(util.hyperlinksToChapterList(menu).reverse());
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#BookText");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.btitle h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.status");
        if (authorLabel != null) {
            const textStart = "Author:";
            const author = authorLabel.textContent;
            if (author.startsWith(textStart)) {
                return author.substring(textStart.length);
            }
        }
        return super.extractAuthor(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        for (const e of element.querySelectorAll("div.ads, div.link, div.adsb")) {
            e.remove();
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div#BookCon h1");
    }
}
