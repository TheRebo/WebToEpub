import {
    Parser,
    NULL_TOC_PROGRESS,
    type TocProgress,
    type WebPage,
    type ChapterLink,
} from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import type { EpubMetaInfo } from "../epub-items";

parserFactory.register("ficbook.net", () => new FicbookParser());
parserFactory.register("fic.fan", () => new FicbookParser());
parserFactory.register("fanfictionero.com", () => new FicbookParser());
parserFactory.register("ficador.com", () => new FicbookParser());

export class FicbookParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("a.part-link")];
        if (links.length === 0) {
            return [
                {
                    sourceUrl: dom.baseURI,
                    title:
                        dom.querySelector(
                            "#part_content > div.title-area.text-center.word-break > h2",
                        )?.textContent ?? "",
                },
            ];
        }
        const chapters: ChapterLink[] = [];
        for (const link of links) {
            chapters.push({
                sourceUrl: link.href,
                title: link.innerText,
            });
            chapterUrlsUI.showTocProgress(chapters);
        }
        return chapters;
    }

    override findCoverImageUrl(dom: Document) {
        return dom.querySelector("meta[property='og:image']")?.getAttribute("content") ?? null;
    }
    // find the node(s) holding the story content
    override findContent(dom: Document) {
        return dom.querySelector("#content");
    }
    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        const paragraphed_text = (content as HTMLElement).innerText
            .split("\n\n")
            .map((x) => "<p>" + x + "</p>")
            .join("");
        const sanitized_text = util
            .sanitize("<div id='content'>" + paragraphed_text + "</div>")
            .querySelector("#content");
        content.replaceChildren();
        if (sanitized_text) {
            util.moveChildElements(sanitized_text, content);
        }
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.heading");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector<HTMLElement>("a.creator-username")?.innerText;
        return author ?? super.extractAuthor(dom);
    }

    override extractLanguage(dom: Document) {
        return dom.querySelector("html")?.getAttribute("lang");
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div.description strong, div.description a")];
        return tags.map((e) => e.textContent).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("meta[name='description']")?.textContent;
    }
    override extractSeriesInfo(dom: Document, metaInfo: EpubMetaInfo) {
        metaInfo.fileName = this.extractTitleImpl(dom)?.textContent ?? "";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#part_content h2[itemprop='headline']");
    }
}
