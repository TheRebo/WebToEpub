import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("vozer.io", () => new VozerParser());
parserFactory.register("congphap.com", () => new VozerParser());
parserFactory.register("quykhu.com", () => new VozerParser());

export class VozerParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const chapters: Chapter[] = [];
        const addedUrls = new Set<string>();
        let maxPage = 1;

        dom.querySelectorAll("a[href*='pagechap=']").forEach((a) => {
            const match = a.getAttribute("href")?.match(/pagechap=(\d+)/);
            if (match) {
                const pageNum = parseInt(match[1] ?? "0", 10);
                if (pageNum > maxPage) {
                    maxPage = pageNum;
                }
            }
        });

        const extractChapters = (docDom: Document): Chapter[] => {
            const list: Chapter[] = [];
            const links = Array.from(
                docDom.querySelectorAll<HTMLAnchorElement>("a[href*='/chuong-']"),
            );

            links.forEach((link) => {
                const text = link.textContent.trim();
                if (!text) return;

                const href = link.getAttribute("href");
                if (href && !href.includes("#")) {
                    const fullUrl = new URL(href, docDom.baseURI).href;
                    const cleanUrl = fullUrl.split("?")[0] ?? fullUrl;

                    if (!addedUrls.has(cleanUrl)) {
                        addedUrls.add(cleanUrl);
                        list.push({
                            title: text.replace(/\s+/g, " "),
                            sourceUrl: fullUrl,
                        });
                    }
                }
            });
            return list;
        };

        chapters.push(...extractChapters(dom));

        if (maxPage > 1) {
            const baseUrl = dom.baseURI.split("?")[0] ?? dom.baseURI;
            const fetchPromises: Promise<Chapter[]>[] = [];

            for (let i = 2; i <= maxPage; i++) {
                const pageUrl = `${baseUrl}?pagechap=${i}`;
                const request = HttpClient.wrapFetch(pageUrl)
                    .then((res) => extractChapters(res.responseXML))
                    .catch(() => []);
                fetchPromises.push(request);
            }

            const results = await Promise.all(fetchPromises);
            results.forEach((list) => {
                if (list && list.length > 0) {
                    chapters.push(...list);
                }
            });
        }

        chapters.sort((a, b) => {
            const numA = parseInt(a.sourceUrl.match(/chuong-(\d+)/)?.[1] ?? "0", 10);
            const numB = parseInt(b.sourceUrl.match(/chuong-(\d+)/)?.[1] ?? "0", 10);
            return numA - numB;
        });

        return chapters;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.text-2xl.font-bold")?.textContent.trim();
    }

    override extractAuthor(dom: Document) {
        const labels = Array.from(dom.querySelectorAll("span, p"));
        const authorLabel = labels.find((el) => el.textContent.includes("Tác giả:"));
        if (authorLabel) {
            const strong =
                authorLabel.parentElement?.querySelector("strong") ||
                authorLabel.querySelector("strong");
            return strong ? strong.textContent.trim() : null;
        }
        return null;
    }

    override extractSubject(dom: Document) {
        const labels = Array.from(dom.querySelectorAll("span, p"));
        const typeLabel = labels.find((el) => el.textContent.includes("Thể loại:"));
        if (typeLabel) {
            const aTag =
                typeLabel.parentElement?.querySelector("a") || typeLabel.querySelector("a");
            return aTag ? aTag.textContent.trim() : null;
        }
        return null;
    }

    override findCoverImageUrl(dom: Document) {
        return (
            dom.querySelector<HTMLMetaElement>("meta[property='og:image']")?.content ||
            util.getFirstImgSrc(dom, "img.border-4")
        );
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1#chapter-title")?.textContent.trim();
    }

    override findContent(dom: Document) {
        return dom.querySelector("ol.chap");
    }
}
