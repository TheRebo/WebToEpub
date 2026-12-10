import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("novelpassion.com", () => new NovelpassionParser());

export class NovelpassionParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("li a")]
            .map((link) => this.linkToChapter(link))
            .filter((s): s is { sourceUrl: string; title: string } => s !== null)
            .reverse();
    }

    linkToChapter(link: HTMLAnchorElement) {
        const title = link.querySelector<HTMLElement>(".sp1");
        return title === null
            ? null
            : {
                  sourceUrl: link.href,
                  title: title.innerText.trim(),
              };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#c_ct");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.psn h2");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h2.dac")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "i.g_thumb");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.g_txt_over")];
    }
}
