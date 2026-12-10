import { Parser, NULL_TOC_PROGRESS, type Chapter, type TocProgress } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

interface TangThuVienChapter extends Chapter {
    isVolume?: boolean;
}

parserFactory.register("tangthuvien.net", () => new TangThuVienParser());

export class TangThuVienParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        const chapters = (await this.getChapterUrlsFromMultipleTocPages(
            dom,
            TangThuVienParser.extractPartialChapterList,
            TangThuVienParser.getUrlsOfTocPages,
            chapterUrlsUI,
        )) as TangThuVienChapter[];

        chapters.sort((a, b) => {
            if (a.isVolume || b.isVolume) return 0;
            const numA = parseInt(a.sourceUrl.match(/chuong-(\d+)/)?.[1] ?? "0", 10);
            const numB = parseInt(b.sourceUrl.match(/chuong-(\d+)/)?.[1] ?? "0", 10);
            return numA - numB;
        });

        return chapters.filter(
            (v, i, a) => v.isVolume || a.findIndex((t) => t.sourceUrl === v.sourceUrl) === i,
        );
    }

    static getUrlsOfTocPages(dom: Document) {
        const urls = [];
        let storyId = dom.querySelector<HTMLInputElement>("input[name='story_id']")?.value;
        if (!storyId) {
            const scripts = Array.from(dom.querySelectorAll("script"));
            for (const script of scripts) {
                const match = (script.textContent ?? "").match(/story_id\s*[:=]\s*['"]?(\d+)['"]?/);
                if (match?.[1]) {
                    storyId = match[1];
                    break;
                }
            }
        }

        let maxPage = 0;
        const paginationLinks = dom.querySelectorAll("ul.pagination li a[onclick*='Loading']");
        paginationLinks.forEach((a) => {
            const match = (a.getAttribute("onclick") ?? "").match(/Loading\((\d+)\)/);
            if (match?.[1]) {
                const p = parseInt(match[1], 10);
                if (p > maxPage) maxPage = p;
            }
        });

        if (storyId) {
            for (let i = 0; i <= maxPage; i++) {
                urls.push(`https://tangthuvien.net/story/chapters?story_id=${storyId}&page=${i}`);
            }
        }
        return urls;
    }

    static extractPartialChapterList(dom: Document): TangThuVienChapter[] {
        const items: TangThuVienChapter[] = [];
        const listItems = dom.querySelectorAll("li");

        listItems.forEach((li) => {
            if (li.classList.contains("divider-chap")) {
                items.push({
                    sourceUrl: "",
                    title: (li.textContent ?? "").trim(),
                    isVolume: true,
                });
            } else {
                const link = li.querySelector("a");
                if (link && link.href.includes("/chuong-")) {
                    items.push(util.hyperLinkToChapter(link));
                }
            }
        });
        return items;
    }

    override findContent(dom: Document) {
        const content =
            dom.querySelector<HTMLElement>(".box-chap") ||
            dom.querySelector<HTMLElement>(".chapter-c-content");
        if (content) {
            const div = dom.createElement("div");
            const text = content.innerText || content.textContent || "";
            const lines = text.split(/\n+/);
            lines.forEach((line) => {
                const trimmed = line.trim();
                if (trimmed.length > 0) {
                    const p = dom.createElement("p");
                    p.textContent = trimmed;
                    div.appendChild(p);
                }
            });
            return div;
        }
        return null;
    }

    override extractTitleImpl(dom: Document) {
        return (
            dom.querySelector(".book-info h1")?.textContent.trim() ||
            dom.querySelector(".truyen-title")?.textContent.trim() ||
            super.extractTitleImpl(dom)
        );
    }

    override extractAuthor(dom: Document) {
        return (
            dom.querySelector("a[href*='tac-gia?author=']")?.textContent.trim() ||
            dom.querySelector(".author")?.textContent.trim() ||
            super.extractAuthor(dom)
        );
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "#bookImg") || util.getFirstImgSrc(dom, ".book-img");
    }

    override findChapterTitle(dom: Document) {
        const titleNode = dom.querySelector(".chapter h2") || dom.querySelector("h2");
        return titleNode ? titleNode.textContent.trim() : super.findChapterTitle(dom);
    }

    override extractDescription(dom: Document) {
        return dom.querySelector(".book-info p.intro")?.textContent.trim() || "";
    }

    override extractSubject(dom: Document) {
        const genres = Array.from(dom.querySelectorAll(".book-info p.tag a.red"));
        return genres.map((g) => g.textContent.trim()).join(", ");
    }
}
