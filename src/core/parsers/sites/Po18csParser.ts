import { Parser, NULL_TOC_PROGRESS, type Chapter, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("po18cs.com", () => new Po18csParser());

export class Po18csParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(
        dom: Document,
        chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS,
    ): Promise<Chapter[]> {
        const menu = [...dom.querySelectorAll("dd.col-md-3")];

        const chapters: Array<{ sourceUrl: string; title: string; isIncludeable: boolean }> = [];
        let prevChapUrl: string | null = null;

        for (const el of menu) {
            const anchor = el.querySelector("a");

            if (anchor) {
                prevChapUrl = anchor.href;

                const chapter = {
                    sourceUrl: anchor.href,
                    title: el.textContent.trim(),
                    isIncludeable: true,
                };

                chapters.push(chapter);

                chapterUrlsUI.showTocProgress([chapter]);

                continue;
            }

            if (prevChapUrl == null) {
                continue;
            }

            //Handle missing chapter link in toc
            await this.rateLimitDelay();
            const options = { parser: this };
            const prevChapDom: Document = (await HttpClient.wrapFetch(prevChapUrl, options))
                .responseXML;

            const nextChapAnchor = prevChapDom.querySelector<HTMLAnchorElement>("#linkNext");
            if (nextChapAnchor == null) {
                continue;
            }

            prevChapUrl = nextChapAnchor.href;

            const chapter = {
                sourceUrl: nextChapAnchor.href,
                title: el.textContent.trim(),
                isIncludeable: true,
            };

            chapters.push(chapter);

            chapterUrlsUI.showTocProgress([chapter]);
        }

        return chapters;
    }

    override findContent(dom: Document) {
        return dom.querySelector("#htmlContent");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".bookTitle");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector(".red");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("#bookIntro")?.textContent?.trim();
    }

    override extractPublisher() {
        return "po18";
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".readTitle");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".col-md-2");
    }

    override async fetchChapter(url: string) {
        const options = {
            parser: this,
            makeTextDecoder: () => new TextDecoder("gbk"),
        };
        return (await HttpClient.wrapFetch(url, options)).responseXML;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("#bookIntro")];
    }
}
