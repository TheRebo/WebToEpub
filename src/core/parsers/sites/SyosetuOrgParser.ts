import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("syosetu.org", () => new SyosetuOrgParser());
parserFactory.register("h.syosetu.org", () => new HSyosetuOrgParser());

export class SyosetuOrgParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const baseUrl = this.getBaseUrl(dom);
        const menu = [...dom.querySelectorAll("div.ss table a[href]")].map((a) =>
            util.hyperLinkToChapter(a),
        );

        //Handle edge case
        const altMenu = [...dom.querySelectorAll<HTMLAnchorElement>(".episode-list__link")].map(
            (a) => {
                return {
                    sourceUrl: a.href,
                    title: a.querySelector(".episode-list__title")?.textContent.trim() ?? "",
                    isIncludeable: true,
                };
            },
        );
        if (altMenu.length !== 0) {
            return altMenu;
        }

        //Handle oneshot page
        let isSingleChapter = false;
        menu.forEach((item) => {
            if (item.sourceUrl.includes("review")) {
                isSingleChapter = true;
            }
        });
        if (isSingleChapter) {
            return this.singleChapterStory(baseUrl, dom);
        }

        //Standard multi-chapters story
        return menu;
    }

    override findContent(dom: Document): Element | null {
        if (dom.querySelector("div.ss .novelmokuzi")) {
            return dom.querySelector("div.ss");
        }
        //Handle oneshot page
        return dom.querySelector("div.ss:nth-child(2)");
    }

    override extractTitleImpl(dom: Document): Element | string | null | undefined {
        let title = dom.querySelector("div.ss [itemprop='name']");
        //Handle oneshot page
        if (title == null) {
            title = dom.querySelector("div.ss p span a");
        }
        return title;
    }

    override extractAuthor(dom: Document): string | null | undefined {
        let authorLabel = dom.querySelector("div.ss div [itemprop='author']");
        //Handle oneshot page
        if (authorLabel?.textContent == null) {
            authorLabel = dom.querySelector("div.ss p a:nth-child(2)");
        }
        //Handle edge case
        if (authorLabel?.textContent == null) {
            authorLabel = dom.querySelector("div.ss p");
            if (authorLabel) {
                const clone = authorLabel.cloneNode(true) as Element;
                clone.querySelector("span")?.remove();
                return clone.textContent?.replace("作：", "").trim();
            }
        }
        return authorLabel?.textContent ?? super.extractAuthor(dom);
    }

    override extractSubject(dom: Document): string | null | undefined {
        const genres = [...dom.querySelectorAll("div.ss [itemprop='genre'] a")];
        const unavailableTags = [...dom.querySelectorAll("div.ss a.alert_color")];
        const tags = [...dom.querySelectorAll("div [itemprop='keywords'] a")];
        return [...genres, ...unavailableTags, ...tags].map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document): string | null | undefined {
        if (dom.querySelector("div.ss div [itemprop='author']") != null) {
            return dom.querySelector("div.ss:nth-child(2)")?.textContent.trim() ?? "";
        }

        //Handle oneshot page
        const container = dom.querySelector("div.ss:nth-child(2)");
        if (!container) {
            return "";
        }
        const desc = [];

        for (const node of container.childNodes) {
            if ((node.textContent ?? "").trim() === "1 / 1") break;

            desc.push(node.textContent);
        }

        return desc.join("\n").trim();
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "div.ss:nth-child(1) p:nth-child(1), div.novelnavi, #maegaki_open, #atogaki_open",
        );
        if (this.userPreferences.removeAuthorNotes.value) {
            util.removeChildElementsMatchingSelector(element, "#maegaki, #atogaki");
        }
        super.removeUnwantedElementsFromContentElement(element);
    }

    override populateUIImpl() {
        const el = document.getElementById("removeAuthorNotesRow");
        if (el) el.hidden = false;
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return dom.querySelector("div.ss span");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        if (dom.querySelector("div.ss div [itemprop='author']") != null) {
            return [...dom.querySelectorAll("div.ss:nth-child(1), div.ss:nth-child(2)")];
        }
        //Handle oneshot page
        return [...dom.querySelectorAll("div.ss:nth-child(1)")];
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "a[href='#fmenu']");
    }
}

export class HSyosetuOrgParser extends SyosetuOrgParser {
    constructor() {
        super();
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "span.alert_color, div.ss:nth-child(1) p:nth-child(2), div.novelnavi, #maegaki_open, #atogaki_open",
        );
        if (this.userPreferences.removeAuthorNotes.value) {
            util.removeChildElementsMatchingSelector(element, "#maegaki, #atogaki");
        }
        super.removeUnwantedElementsFromContentElement(element);
    }
}
