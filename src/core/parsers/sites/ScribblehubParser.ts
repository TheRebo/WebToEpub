import { Parser, NULL_TOC_PROGRESS, type Chapter, type TocProgress } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("scribblehub.com", () => new ScribblehubParser());

export class ScribblehubParser extends Parser {
    tocURL: string = "";

    constructor() {
        super();
        this.minimumThrottle = 7500;
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        this.tocURL = dom.baseURI;
        const baseUrl = dom.baseURI;
        let nextTocIndex = 1;
        const numChapters = parseInt(dom.querySelector("span.cnt_toc")?.textContent ?? "0");
        const nextTocPageUrl = function (
            _dom: Document,
            chapters: Chapter[],
            lastFetch: Chapter[],
        ) {
            // site has bug, sometimes, won't return chapters, so
            // don't loop forever when this happens
            return chapters.length < numChapters && 0 < lastFetch.length
                ? `${baseUrl}?toc=${++nextTocIndex}`
                : null;
        };

        // ScribbleHub's Cloudflare protection permanently 403-blocks the client
        // if a ToC page request arrives without a Referer, so fetch the pages
        // sequentially, sending the previous ToC page as the Referer each time.
        let chapters = ScribblehubParser.getChapterUrlsFromTocPage(dom);
        chapterUrlsUI.showTocProgress(chapters);
        let url = nextTocPageUrl(dom, chapters, chapters);
        let referer = dom.baseURI;
        while (url != null) {
            await this.rateLimitDelay();
            await HttpClient.setDeclarativeNetRequestRules(
                ScribblehubParser.makeFetchRules(referer),
            );
            dom = (await HttpClient.wrapFetch(url)).responseXML;
            referer = url;
            const partialList = ScribblehubParser.getChapterUrlsFromTocPage(dom);
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);
            url = nextTocPageUrl(dom, chapters, partialList);
        }
        return chapters.reverse();
    }

    static getChapterUrlsFromTocPage(dom: Document) {
        return [...dom.querySelectorAll("a.toc_a")].map((a) => util.hyperLinkToChapter(a));
    }

    static makeFetchRules(referer: string) {
        return [
            {
                id: 1,
                priority: 1,
                action: {
                    type: "modifyHeaders",
                    requestHeaders: [
                        {
                            header: "referer",
                            operation: "set" as const,
                            value: referer,
                        },
                        {
                            header: "sec-fetch-dest",
                            operation: "set" as const,
                            value: "document",
                        },
                        {
                            header: "sec-fetch-mode",
                            operation: "set" as const,
                            value: "navigate",
                        },
                        {
                            header: "sec-fetch-site",
                            operation: "set" as const,
                            value: "same-origin",
                        },
                    ],
                },
                condition: {
                    urlFilter: "*://www.scribblehub.com/*",
                },
            },
        ];
    }

    override async fetchChapter(url: string) {
        await HttpClient.setDeclarativeNetRequestRules(
            ScribblehubParser.makeFetchRules(this.tocURL),
        );

        return (await HttpClient.wrapFetch(url)).responseXML;
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.fic_row, div#chp_raw");
    }

    override populateUIImpl() {
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.fic_title");
    }

    override extractAuthor(dom: Document) {
        const author = dom.querySelector("span.auth_name_fic");
        return author === null ? super.extractAuthor(dom) : author.textContent;
    }

    override extractSubject(dom: Document) {
        let selector = "[property='genre']";
        if (
            !(
                (document.getElementById("lesstagsCheckbox") as HTMLInputElement | null)?.checked ??
                true
            )
        ) {
            selector += ", .stag";
        }
        const tags = [...dom.querySelectorAll(selector)];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return this.extractDescriptionInternal(dom)?.innerText?.trim();
    }
    // unwrap the description from the readmore that you may get on mobile
    extractDescriptionInternal(dom: Document) {
        const desc = dom.querySelector<HTMLElement>(".wi_fic_desc");
        if (desc != null) {
            desc.querySelectorAll(".dots, .morelink").forEach((e) => e.remove());
            desc.querySelectorAll(".testhide").forEach((e) => e.replaceWith(...e.childNodes));
        }

        return desc;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.chapter-title")?.textContent ?? null;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.fic_image");
    }

    override preprocessRawDom(webPageDom: Document) {
        const content = this.findContent(webPageDom);
        if (content == null) {
            return;
        }

        this.tagAuthorNotesBySelector(content, ".wi_authornotes, .wi_news");

        // spoilers
        for (const element of content.querySelectorAll(".sp-wrap")) {
            element.querySelector(".sp-body>.spdiv")?.remove();

            const spHead = element.querySelector(".sp-head");
            const spBody = element.querySelector(".sp-body");
            if (spHead && spBody) {
                const details = webPageDom.createElement("details");
                const summary = webPageDom.createElement("summary");
                summary.append(...spHead.childNodes);
                details.append(summary);
                details.append(...spBody.childNodes);

                element.replaceWith(details);
            }
        }

        // anouncements
        for (const element of content.querySelectorAll(".wi_news_title")) {
            element.setAttribute("style", "font-weight: bold");
            element.querySelector(".fa-exclamation-triangle")?.replaceWith("⚠");
        }

        // author notes
        for (const element of content.querySelectorAll(".p-avatar-wrap")) {
            element.remove();
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        function cleanTag(tag: HTMLElement, index: number, array: HTMLElement[]) {
            const out = tag.ownerDocument.createElement("a");
            out.setAttribute("href", tag.getAttribute("href") ?? "");
            out.innerText = tag.innerText;
            return index < array.length - 1 ? [out, ", "] : [out];
        }

        const info: Array<string | Node> = [];

        info.push((dom.createElement("div").innerHTML = "<p><b>Synopsis</b></p>"));
        const synopsis = this.extractDescriptionInternal(dom);
        if (synopsis) {
            info.push(...synopsis.childNodes);
        }

        const genre = dom.querySelectorAll<HTMLElement>(".wi_fic_genre a.fic_genre");
        if (genre.length > 0) {
            info.push((dom.createElement("div").innerHTML = "<p><b>Genre</b></p>"));
            info.push(...[...genre].flatMap(cleanTag));
        }

        const fandom = dom.querySelectorAll<HTMLElement>(".wi_fic_genre a.stag");
        if (fandom.length > 0) {
            info.push((dom.createElement("div").innerHTML = "<p><b>Fandom</b></p>"));
            info.push(...[...fandom].flatMap(cleanTag));
        }

        const tags = dom.querySelectorAll<HTMLElement>(".wi_fic_showtags a.stag");
        if (tags.length > 0) {
            info.push((dom.createElement("div").innerHTML = "<p><b>Tags</b></p>"));
            info.push(...[...tags].flatMap(cleanTag));
        }

        return info;
    }
}
