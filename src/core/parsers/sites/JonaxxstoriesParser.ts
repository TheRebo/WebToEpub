import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";
import { NULL_TOC_PROGRESS, type TocProgress } from "../parser";

parserFactory.register("jonaxxstories.com", () => new JonaxxstoriesParser());

export class JonaxxstoriesParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        return (
            await this.getChapterUrlsFromMultipleTocPages(
                dom,
                this.extractPartialChapterList,
                this.getUrlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    getUrlsOfTocPages(dom: Document) {
        const urls: string[] = [];
        const lastLink = [
            ...dom.querySelectorAll<HTMLAnchorElement>(".nav-links a:not(.next)"),
        ].slice(-1)[0];
        if (lastLink != null) {
            const max = parseInt(lastLink.textContent ?? "");
            let href = lastLink.href;
            const index = href.lastIndexOf("/", href.length - 2);
            href = href.substring(0, index + 1);
            for (let i = 2; i <= max; ++i) {
                urls.push(href + i + "/");
            }
        }
        return urls;
    }

    extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll(".entry-title a")].map((a) => util.hyperLinkToChapter(a));
    }
}
