import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("goldennovel.com", () => new GoldennovelParser());

export class GoldennovelParser extends Parser {
    override async getChapterUrls(dom: Document) {
        let chapters = util.hyperlinksToChapterList(dom.querySelector("ul.np-toc"));
        const pageLinks = [
            ...dom.querySelectorAll<HTMLAnchorElement>(
                "nav.np-toc__pager a.page-numbers:not(.next)",
            ),
        ];
        const lastPage = Math.max(
            1,
            ...pageLinks.map((a) => parseInt(a.textContent)).filter((n) => !isNaN(n)),
        );
        const firstPageLink = pageLinks[0];
        if (firstPageLink) {
            for (let page = 2; page <= lastPage; ++page) {
                const url = new URL(firstPageLink.href);
                url.searchParams.set("chpage", String(page));
                const pageDom = (await HttpClient.fetchHtml(url.href)).responseXML;
                chapters = chapters.concat(
                    util.hyperlinksToChapterList(pageDom.querySelector("ul.np-toc")),
                );
            }
        }
        return chapters;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.np-chapter__content");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.np-chapter__title");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.np-novel__title");
    }

    override extractAuthor(dom: Document) {
        const authorLink = dom.querySelector("ul.np-novel__facts a[href*='/author/']");
        return authorLink ? authorLink.textContent.trim() : super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.np-novel__cover");
    }
}
