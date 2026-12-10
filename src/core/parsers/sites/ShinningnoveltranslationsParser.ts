import { Parser, type Chapter, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { RoyalRoadParser } from "./RoyalRoadParser";

parserFactory.register(
    "shinningnoveltranslations.com",
    () => new ShinningnoveltranslationsParser(),
);

export class ShinningnoveltranslationsParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const all = [...dom.querySelectorAll(".entry-content p")];
        const chapters: Chapter[] = [];
        let isfree = false;
        for (let i = 0; i < all.length; i++) {
            const p = all[i];
            if (p?.textContent === "Free") {
                isfree = true;
            }
            const ret = p?.firstChild;
            if (ret instanceof Element && ret.tagName.toLowerCase() === "a") {
                const anchor = ret as HTMLAnchorElement;
                if (anchor.href?.includes("shinningnoveltranslations.com")) {
                    chapters.push({
                        sourceUrl: anchor.href,
                        title: anchor.textContent ?? "",
                        isIncludeable: isfree,
                    });
                }
            }
        }
        return chapters.reverse();
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".wp-block-post-title")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector<HTMLImageElement>(".wp-block-image > img")?.src ?? null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".entry-content")];
    }

    override findContent(dom: Document) {
        return dom.querySelector(".entry-content");
    }

    override removeNextAndPreviousChapterHyperlinks(_webPage: WebPage, content: Element) {
        util.removeElements(content.querySelectorAll(".wp-block-columns"));
        RoyalRoadParser.removeOlderChapterNavJunk(content);
    }
}
