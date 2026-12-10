import { Parser } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("skydemonorder.com", () => new SkydemonorderParser());

export class SkydemonorderParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [
            ...dom.querySelectorAll<HTMLAnchorElement>(
                "a.block.py-2\\.5.border-b.border-border.group",
            ),
        ]
            .map((a) => this.hyperLinkToChapter(a))
            .reverse();
    }

    hyperLinkToChapter(link: HTMLAnchorElement) {
        const titleText = (link.querySelector("span")?.textContent ?? "").trim();

        return {
            sourceUrl: link.href,
            title: `${titleText}`,
        };
    }

    override preprocessRawDom(webPageDom: Document) {
        for (const tag of webPageDom.querySelectorAll("live, comments, epicstream")) {
            const div = webPageDom.createElement("div");

            while (tag.firstChild) {
                div.appendChild(tag.firstChild);
            }

            tag.replaceWith(div);
        }
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("#chapter-body");

        if (!content) {
            return null;
        }

        const unwrap = (element: Element) => {
            for (const child of [...element.children]) {
                if (child.tagName !== "P" && child.tagName !== "DIV") {
                    unwrap(child);

                    while (child.firstChild) {
                        element.insertBefore(child.firstChild, child);
                    }

                    child.remove();
                } else {
                    unwrap(child);
                }
            }
        };

        unwrap(content);

        return content;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1");
    }

    override findChapterTitle(dom: Document) {
        const h1 = dom.querySelector("h1");
        return h1 ? (h1.textContent ?? "").trim() : "";
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>("div.order-1.flex.justify-center img");

        if (!img) {
            return null;
        }

        return img.getAttribute("src") || img.src || null;
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div[x-ref='desc'] p")];
    }
}
