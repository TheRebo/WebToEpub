import { Parser, NULL_TOC_PROGRESS, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("empirenovel.com", () => new EmpirenovelParser());

export class EmpirenovelParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const tocPage1chapters = this.extractPartialChapterList(dom);
        const urlsOfTocPages = this.getUrlsOfTocPages(dom);
        return (
            await this.getChaptersFromAllTocPages(
                tocPage1chapters,
                this.extractPartialChapterList,
                urlsOfTocPages,
                chapterUrlsUI,
            )
        ).reverse();
    }

    getUrlsOfTocPages(dom: Document) {
        const urls = [];
        const indices = [...dom.querySelectorAll<HTMLAnchorElement>(".pagination a")]
            .map((item) => new URL(item?.href)?.searchParams?.get("page"))
            .filter((item) => item !== null)
            .map((item) => parseInt(item));
        const firstLink = dom.querySelector<HTMLAnchorElement>(".pagination a");
        if (0 < indices.length && firstLink) {
            const urlbuilder = new URL(firstLink.href);
            const lastIndex = Math.max(...indices);
            for (let i = 2; i <= lastIndex; ++i) {
                urlbuilder.searchParams.set("page", String(i));
                urls.push(urlbuilder.href);
            }
        }
        return urls;
    }

    extractPartialChapterList(dom: Document) {
        return [...dom.querySelectorAll<HTMLAnchorElement>("a.chapter_link")].map((link) => {
            link.querySelector(".small")?.remove();
            return {
                sourceUrl: link.href,
                title: link.innerText.trim(),
            };
        });
    }

    override findContent(dom: Document) {
        return dom.querySelector("#read-novel");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div:nth-child(2) > div > span > a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div:nth-child(1) > ul a")];
        const regex = new RegExp("^#");
        return tags.map((e) => e.textContent.trim().replace(regex, "")).join(", ");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1:not(.show_title)");
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.cover");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [
            ...dom.querySelectorAll("div.col-sm.pe-sm-0 > div:nth-child(1)"),
            ...dom.querySelectorAll("div.bg_dark.p-3.my-2.rounded-3.show_details.max-sm-250.w-100"),
        ];
    }
}
