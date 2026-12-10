import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";

/*
  Parses www.readlightnovel.com
*/

parserFactory.register("readlightnovel.me", () => new ReadLightNovelParser());
parserFactory.register("readlightnovel.meme", () => new ReadLightNovelParser());
//dead url
parserFactory.register("readlightnovel.org", () => new ReadLightNovelParser());
//dead url
parserFactory.register("readlightnovel.today", () => new ReadLightNovelParser());

export class ReadLightNovelParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chaptersDiv = dom.querySelector("div.chapters");
        const chapters = util.hyperlinksToChapterList(
            chaptersDiv,
            this.isChapterHref,
            this.getChapterArc,
        );
        if (0 < chapters.length) {
            return Promise.resolve(chapters);
        } else {
            return Promise.reject(new Error(UIText.Error.noChaptersFound()));
        }
    }

    isChapterHref(link: Element) {
        return (link as HTMLAnchorElement).hash === "";
    }

    getChapterArc(link: Element) {
        let parent: Element | null = link.parentElement;
        let panelDiv: Element | null = null;
        let arc: string | null = null;
        // find outermost <div> of panel
        while (panelDiv === null && parent !== null) {
            if (
                parent.tagName.toLowerCase() === "div" &&
                parent.className === "panel panel-default"
            ) {
                panelDiv = parent;
            } else {
                parent = parent.parentElement;
            }
        }

        // get the title
        if (panelDiv !== null) {
            const titleDiv = panelDiv.querySelector<HTMLElement>("div.panel-heading");
            if (titleDiv !== null) {
                arc = titleDiv.innerText.trim();
            }
        }
        return arc;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.block-title");
    }

    override extractAuthor(dom: Document) {
        const div = util.getElement(
            dom,
            "div",
            (d) =>
                d.className === "novel-detail-item" &&
                this.novelDetailHeaderName(d) === "Author(s)",
        );
        if (div !== null) {
            const li = div.querySelector<HTMLElement>("li");
            if (li != null) {
                return li.innerText;
            }
        }
        return super.extractAuthor(dom);
    }

    novelDetailHeaderName(div: Element) {
        const header = div.querySelector<HTMLElement>("div.novel-detail-item-header");
        if (header !== null) {
            return header.innerText.trim();
        }
        return "";
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.novel-cover");
    }

    // find the node(s) holding the story content
    override findContent(dom: Document) {
        return dom.querySelector("div[class^='chapter-content']");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        const firstBr = element.querySelector("br:first-of-type");
        const ch = firstBr?.nextSibling ?? null;
        if (ch instanceof CharacterData && ch.data.includes("Chapter")) {
            const secondBr = ch.nextSibling;
            if (secondBr instanceof Element && secondBr.tagName === "BR") {
                firstBr?.remove();
                ch.remove();
                secondBr.remove();
            }
        }

        for (const a of element.querySelectorAll(".adsbyvli")) {
            const toDelete: Element[] = [];
            const center = a.parentElement;
            let temp = this.addPreviousSiblingIfMatches(center, "BR", toDelete);
            this.addPreviousSiblingIfMatches(temp, "BR", toDelete);
            temp = this.addNextSiblingIfMatches(center, "BR", toDelete);
            temp = this.addNextSiblingIfMatches(temp, "BR", toDelete);
            this.addNextSiblingIfMatches(temp, "HR", toDelete);

            if (center?.tagName === "CENTER") {
                center.remove();
            }
            util.removeElements(toDelete);
        }

        for (const small of element.querySelectorAll(".ads-title")) {
            const toDelete: Element[] = [];
            this.addPreviousSiblingIfMatches(small, "BR", toDelete);
            let temp = this.addNextSiblingIfMatches(small, "BR", toDelete);
            temp = this.addNextSiblingIfMatches(temp, "CENTER", toDelete);
            this.addNextSiblingIfMatches(temp, "HR", toDelete);

            small.remove();
            util.removeElements(toDelete);
        }

        for (const s of element.querySelectorAll("center > script")) {
            const toDelete: Element[] = [];
            const center = s.parentElement;
            this.addNextSiblingIfMatches(center, "HR", toDelete);

            center?.remove();
            util.removeElements(toDelete);
        }

        super.removeUnwantedElementsFromContentElement(element);
        util.removeChildElementsMatchingSelector(
            element,
            "div.row, " + ".alert, img[src*='/magnify-clip.png'], div.hidden, p.hid",
        );
        this.removeShareThisLinks(element);
    }

    addPreviousSiblingIfMatches(
        element: Element | null,
        tagName: string,
        list: Element[],
    ): Element | null {
        return this.addSiblingIfMatches(element, tagName, list, (e) => e.previousElementSibling);
    }

    addNextSiblingIfMatches(
        element: Element | null,
        tagName: string,
        list: Element[],
    ): Element | null {
        return this.addSiblingIfMatches(element, tagName, list, (e) => e.nextElementSibling);
    }

    addSiblingIfMatches(
        element: Element | null,
        tagName: string,
        list: Element[],
        op: (e: Element) => Element | null,
    ): Element | null {
        if (element === null) {
            return null;
        }
        let sibling = op(element);

        if (!sibling && element.parentElement !== null) {
            sibling = op(element.parentElement);
        }

        if (sibling !== null) {
            if (sibling.tagName === tagName) {
                list.push(sibling);
            } else {
                sibling = null;
            }
        }
        return sibling;
    }

    removeShareThisLinks(element: Element) {
        const shareLinks = element.querySelectorAll(
            "span.st_facebook, " + "span.st_twitter, span.st_googleplus",
        );
        for (const share of shareLinks) {
            const parent = share.parentElement;
            if (parent && parent.tagName.toLowerCase() === "p") {
                parent.remove();
            }
            share.remove();
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.novel-details")];
    }
}
