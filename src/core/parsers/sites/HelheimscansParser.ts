import { Parser } from "../parser";
import { parserFactory } from "../registry";

//dead urls
parserFactory.register("helheimscans.com", () => new HelheimscansParser());
parserFactory.register("helheimscans.org", () => new HelheimscansParser());
//Helheim Scans moved to Helio Scans
parserFactory.register("helioscans.com", () => new HelheimscansParser());

export class HelheimscansParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("#chapters_panel a")]
            .map(this.linkToChapter)
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        const title = link.querySelector("span")?.textContent.trim() ?? "";
        const coinimg = link.querySelector("img");
        return {
            sourceUrl: link.href,
            title: title,
            isIncludeable: coinimg == null,
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("#pages");
    }

    override preprocessRawDom(dom: Document) {
        const imgs = [...dom.querySelectorAll<HTMLImageElement>("#pages img.lazy[uid]")];
        for (const img of imgs) {
            img.src = `https://image.meowing.org/uploads/${img.getAttribute("uid")}`;
        }
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("title");
    }

    override findCoverImageUrl(dom: Document) {
        const container = dom.querySelector("div[style^=--photo]");
        const url = container?.getAttribute("style")?.split("(")[1];
        return url ? url.substring(0, url.length - 1) : null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const meta = dom.querySelector("meta[name='description']");
        if (meta) {
            const p = dom.createElement("p");
            p.textContent = meta.getAttribute("content");
            return [p];
        }
        return [];
    }
}
