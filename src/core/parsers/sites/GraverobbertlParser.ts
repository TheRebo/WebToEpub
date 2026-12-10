import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

//dead url/ parser
parserFactory.register("graverobbertl.site", () => new GraverobbertlParser());

export class GraverobbertlParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const links = [...dom.querySelectorAll<HTMLAnchorElement>("div.post-entry ul a")].filter(
            (a) => a.host !== "graverobbertl.wordpress.com",
        );
        return links.map((a) => util.hyperLinkToChapter(a));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.post-entry");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "div.wp-block-column");
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("div.post-header h1");
    }

    override async fetchChapter(url: string) {
        let dom = (await HttpClient.wrapFetch(url)).responseXML;
        const content = this.findContent(dom);

        // if only a couple of chapters, and there's a link, with "click me", chase the link
        if (content !== null) {
            const paragraphCount = [...content.querySelectorAll("p")].length;
            const links = [...content.querySelectorAll("a")].filter(
                (a) =>
                    a.host === "graverobbertl.site" &&
                    (a.textContent ?? "").toLowerCase().includes("click here"),
            );
            const firstLink = links[0];
            if (paragraphCount < 20 && firstLink) {
                dom = (await HttpClient.wrapFetch(firstLink.href)).responseXML;
            }
        }
        return dom;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const postEntry = dom.querySelector("div.post-entry");
        if (!postEntry) return [];
        const children = postEntry.children;
        const filtered: Element[] = [];
        for (let i = 0; i < children.length; ++i) {
            const e = children[i];
            if (!e) continue;
            if (e.tagName === "P") {
                filtered.push(e);
            }
            if (e.tagName === "H2" || e.tagName === "UL") {
                break;
            }
        }
        return filtered;
    }
}
