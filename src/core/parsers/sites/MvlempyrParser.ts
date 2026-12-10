import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.registerDeadSite("mvlempyr.com", () => new MvlempyrParser());
parserFactory.register("mvlempyr.io", () => new MvlempyrParser());

export class MvlempyrParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 1000;
    }

    override async getChapterUrls(dom: Document) {
        const imgLink =
            dom.querySelector<HTMLImageElement>("div.novel-image-wrapper img")?.src ?? "";
        const slug = (imgLink.split("/").pop() ?? "").split(".")[0];
        const countText = dom.querySelector("div#chapter-count")?.textContent ?? "";
        let chapterCount = parseInt(countText) ? parseInt(countText) : -1;
        const chapterTitles = [...dom.querySelectorAll("a.chapter-item h3")].map((el) =>
            el.textContent.replace(/^\d+\.\s*/, ""),
        );

        if (chapterCount === -1) {
            const regex = new RegExp("numberOfChapters.*?,");
            const regex2 = new RegExp("[0-9]+");
            const script = [...dom.scripts].map((a) => a.outerHTML);
            chapterCount = parseInt(
                script
                    .filter((a) => a.match(regex))[0]
                    ?.match(regex)?.[0]
                    ?.match(regex2)?.[0] ?? "0",
            );
        }
        const chapterList = [];

        for (let i = 1; i <= chapterCount; i++) {
            const link = `https://www.mvlempyr.io/chapter/${slug}-${i}`;
            if (chapterTitles[i - 1] === undefined) {
                chapterList.push({
                    sourceUrl: link,
                    title: "[placeholder]",
                });
            } else {
                chapterList.push({
                    sourceUrl: link,
                    title: chapterTitles[i - 1],
                });
            }
        }
        return chapterList;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div#chapter") || dom.querySelector("#chapter-content");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.novel-title");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.mobileauthorname");
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#span-28-1305853")?.textContent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel-image-wrapper");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const epubDescription = [...dom.querySelectorAll("div.synopsis")];
        return epubDescription.map((e) =>
            e.innerHTML.replace(/<br><br>/g, "\n\n").replace(/<br>/g, "\n"),
        );
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div.genere-tagslist a")];
        const regex = new RegExp("^#");
        return tags.map((e) => e.textContent.trim().replace(regex, "")).join(", ");
    }
}
