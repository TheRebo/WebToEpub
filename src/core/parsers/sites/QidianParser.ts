import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

/*
   parses Qidian International site
*/

parserFactory.register("webnovel.com", () => new QidianParser());

interface QidianChapterContentItem {
    content: string;
}

interface QidianChapterPageItem {
    url: string;
}

interface QidianChapterInfo {
    chapterName: string;
    contents?: QidianChapterContentItem[];
    chapterPage?: QidianChapterPageItem[];
    notes?: {
        note?: string;
    };
}

interface QidianChapInfoJson {
    chapterInfo: QidianChapterInfo;
}

export class QidianParser extends Parser {
    ChacheChapterTitle: Map<string, string>;

    constructor() {
        super();
        this.minimumThrottle = 50; //Minimal delay to reduce frequency of 445 errors.
        this.ChacheChapterTitle = new Map();
    }

    override async getChapterUrls(dom: Document) {
        if (!dom.baseURI.match(new RegExp("/catalog$"))) {
            let newURL = dom.baseURI;
            let regex = new RegExp("(/book/(?:.*?_)?\\d+\\b).*");
            newURL = newURL.replace(regex, "$1/catalog");
            regex = new RegExp("(/comic/(?:.*?_)?\\d+\\b).*");
            newURL = newURL.replace(regex, "$1/catalog");
            dom = (await HttpClient.wrapFetch(newURL)).responseXML;
        }
        let links = Array.from(dom.querySelectorAll<HTMLAnchorElement>("ul.content-list a"));
        if (links.length === 0) {
            links = Array.from(dom.querySelectorAll<HTMLAnchorElement>("div.volume-item ol a"));
        }
        return links.map(QidianParser.linkToChapter);
    }

    static isLinkLocked(link: Element) {
        const img = link.querySelector("svg > use");
        return img != null && img.getAttribute("xlink:href") === "#i-lock";
    }

    static linkToChapter(link: HTMLAnchorElement) {
        let title = link.textContent ?? "";
        let element = link.querySelector("strong");
        if (element !== null) {
            title = (element.textContent ?? "").trim();
            if (
                !(
                    (
                        document.getElementById(
                            "removeChapterNumberCheckbox",
                        ) as HTMLInputElement | null
                    )?.checked ?? false
                )
            ) {
                element = link.querySelector("i");
                if (element !== null) {
                    title = element.textContent + ": " + title;
                }
            }
        }
        return {
            sourceUrl: link.href,
            title: title,
            isIncludeable: !QidianParser.isLinkLocked(link),
        };
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.chapter_content");
    }

    override preprocessRawDom(webPage: Document) {
        if (this.ChacheChapterTitle.size === 0) {
            const pagesToFetch = [...this.state.webPages.values()].filter((c) => c.isIncludeable);
            pagesToFetch.map((a) => this.ChacheChapterTitle.set(a.sourceUrl, a.title ?? ""));
        }
        let content = this.findContent(webPage);
        if (content !== null) {
            content = this.cleanRawDom(content);
            return;
        }
        const json = this.findChapterContentJson(webPage);
        if (json === null) {
            return;
        }
        content = webPage.createElement("div");
        content.className = "chapter_content";
        webPage.body.appendChild(content);
        this.addHeader(webPage, content, json.chapterInfo.chapterName);
        for (const c of json.chapterInfo?.contents ? json.chapterInfo.contents : []) {
            this.addParagraph(webPage, content, c.content);
        }
        for (const c of json.chapterInfo?.chapterPage ? json.chapterInfo.chapterPage : []) {
            this.addComicPage(webPage, content, c.url);
        }
        if (!this.userPreferences.removeAuthorNotes.value) {
            const notes = json.chapterInfo.notes?.note ?? null;
            if (notes !== null && !util.isNullOrEmpty(notes)) {
                const container = this.addNoteContainer(webPage, content);
                this.addHeader(webPage, container, "Notes");
                this.addParagraph(webPage, container, notes);
            }
        }
        for (const e of [
            ...webPage.querySelectorAll(
                "div.j_bottom_comment_area, div.user-links-wrap, div.g_ad_ph",
            ),
        ]) {
            e.remove();
        }
    }

    cleanRawDom(content: Element) {
        //Remove repeating & unused metadata from document. Approximately halves body length.
        content.querySelectorAll("i.para-comment_num, i.para-comment").forEach((i) => i.remove());
        content.querySelectorAll("div.db").forEach((i) => i.removeAttribute("data-ejs"));
        const tmptitle = this.ChacheChapterTitle.get(content.baseURI);
        const newtitlenode = document.createElement("h1");
        if (tmptitle === undefined || tmptitle === "[placeholder]") {
            const titleEl = content.querySelector("div.chapter_content h1");
            const titleDupChapRegex = titleEl
                ? new RegExp(String.raw`(\w+[\s\-]+\d+):\s*\1:?(.*)`, "i").exec(
                      titleEl.textContent ?? "",
                  )
                : null;
            if (titleEl && titleDupChapRegex && titleDupChapRegex.length > 2) {
                const newtitleText = document.createTextNode(
                    (titleDupChapRegex[1] ?? "") + (titleDupChapRegex[2] ?? ""),
                );
                newtitlenode.appendChild(newtitleText);
                titleEl.replaceWith(newtitlenode);
            }
        } else {
            const newtitleText = document.createTextNode(tmptitle);
            newtitlenode.appendChild(newtitleText);
            content.querySelector("div.chapter_content h1")?.replaceWith(newtitlenode);
        }
        return content;
    }

    findChapterContentJson(dom: Document): QidianChapInfoJson | null {
        const searchString = "var chapInfo=";
        const matched = [...dom.querySelectorAll("script")]
            .map((s) => s.textContent ?? "")
            .filter((s) => s.startsWith(searchString))
            .map((s) => util.locateAndExtractJson(this.fixExcaping(s), searchString))[0];
        return (matched as QidianChapInfoJson | null | undefined) ?? null;
    }

    fixExcaping(s: string) {
        return this.stripBackslash(s).replace(/\n|\r|<\/?p>/g, "");
    }

    addHeader(webPage: Document, content: Element, text: string) {
        this.addElement(webPage, content, "h3", text);
    }

    addParagraph(webPage: Document, content: Element, text: string) {
        this.addElement(webPage, content, "p", text);
    }

    addComicPage(webPage: Document, content: Element, text: string) {
        const t = webPage.createElement("img");
        t.src = text;
        content.appendChild(t);
        return t;
    }

    addNoteContainer(webPage: Document, content: Element) {
        const container = this.addElement(webPage, content, "div", "");
        this.tagAuthorNotes([container]);
        return container;
    }

    addElement(webPage: Document, content: Element, tag: string, text: string) {
        const t = webPage.createElement(tag);
        t.textContent = text;
        content.appendChild(t);
        return t;
    }

    stripBackslash(s: string) {
        const singleEscapeChars = '"\\';
        const stripChars = "bfnrtv";
        let temp = "";
        let i = 0;
        while (i < s.length) {
            if (s[i] === "\\") {
                ++i;
                const ch = s[i] ?? "";
                if (stripChars.includes(ch)) {
                    temp += " ";
                } else {
                    if (singleEscapeChars.includes(ch)) {
                        temp += "\\";
                    }
                    temp += ch;
                }
            } else {
                temp += s[i] ?? "";
            }
            ++i;
        }
        return temp;
    }

    override populateUIImpl() {
        {
            const el = document.getElementById("removeAuthorNotesRow");
            if (el) el.hidden = false;
        }
        {
            const el = document.getElementById("removeChapterNumberRow");
            if (el) el.hidden = false;
        }
    }

    // title of the story
    override extractTitleImpl(dom: Document) {
        const title = dom.querySelector("div.chapter_content h1");
        return title;
    }

    override extractAuthor(dom: Document) {
        return dom.querySelector("a.c_primary")?.textContent ?? super.extractAuthor(dom);
    }

    override removeUnwantedElementsFromContentElement(content: Element) {
        util.removeChildElementsMatchingSelector(
            content,
            "form.cha-score, div.cha-bts, pirate, div.cha-content div.user-links-wrap, div.tac",
        );
        this.tagAuthorNotesBySelector(content, "div.m-thou");
        super.removeUnwantedElementsFromContentElement(content);
    }

    override findCoverImageUrl(dom: Document) {
        const imgs = [...dom.querySelectorAll<HTMLImageElement>("div.det-hd i.g_thumb img")];
        const lastImg = imgs.pop();
        return lastImg === undefined ? util.getFirstImgSrc(dom, "div.det-hd") : lastImg.src;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div._mn, div.det-abt")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "div._ft, span.g_star");
    }

    override extractSubject(dom: Document) {
        const tags = [...dom.querySelectorAll("div.m-tags a")];
        return tags.map((e) => (e.textContent ?? "").replace(" # ", "").trim()).join(", ");
    }

    override extractDescription(dom: Document) {
        return dom.querySelector("div.det-abt p.c_000")?.textContent?.trim() ?? "";
    }
}
