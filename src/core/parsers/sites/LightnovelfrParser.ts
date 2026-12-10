import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("lightnovelfr.com", () => new LightnovelfrParser());

export class LightnovelfrParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>(".eplister a")]
            .map((link) => this.linkToChapter(link))
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title:
                (link.querySelector(".epl-num")?.textContent ?? "") +
                " " +
                (link.querySelector(".epl-title")?.textContent ?? ""),
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector(".entry-content") || dom.querySelector(".postbody");
    }

    override findChapterTitle(dom: Document) {
        const epheader = dom.querySelector(".epheader");
        if (epheader !== null) {
            const h1 = epheader.querySelector("h1");
            const cat = epheader.querySelector(".cat-series");
            return (h1?.textContent ?? "") + " " + (cat?.textContent ?? "");
        }
        return dom.querySelector("h1");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".sertothumb");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll(".sersys")];
    }
}
