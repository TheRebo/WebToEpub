import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { FetchCache } from "../runtime";

parserFactory.register("fanficparadise.com", () => new FanFicParadiseParser());

export class FanFicParadiseParser extends Parser {
    cache: FetchCache;

    constructor() {
        super();
        this.cache = new FetchCache();
        this.minimumThrottle = 50; //182 at 20
    }

    override async getChapterUrls(dom: Document) {
        const chapters = [
            ...dom.querySelectorAll<HTMLAnchorElement>("li.threadmarkListItem a"),
        ].filter(this.isLinkToChapter);
        return chapters.map((a) => util.hyperLinkToChapter(a));
    }

    isLinkToChapter(link: HTMLAnchorElement) {
        return (
            !link.querySelector("date") && !new URL(link.href).pathname.startsWith("/awards/award")
        );
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h1.p-title-value");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a.username");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override async fetchChapter(url: string) {
        const fetchedDom = await this.cache.fetch(url);
        const newDoc = Parser.makeEmptyDocForContent(url);
        const newUrl = new URL(url);
        const id =
            newUrl.hash.substring(1) || newUrl.href.substring(newUrl.href.lastIndexOf("/") + 1);
        let parent: Element | null;
        if (id === "") {
            parent = fetchedDom.querySelector("li.hasThreadmark");
        } else {
            parent = fetchedDom.querySelector(`li.hasThreadmark[id='${id}']`);
        }
        if (parent !== null) {
            this.addTitleToChapter(newDoc, parent);
            const content = parent.querySelector(".messageContent article");
            if (content !== null) {
                util.resolveLazyLoadedImages(content, "img.lazyload");
                newDoc.content.appendChild(content);
            }
        }
        return newDoc.dom;
    }

    addTitleToChapter(newDoc: { dom: Document; content: Element }, parent: Element) {
        const titleElement = parent.querySelector("span.label");
        const title = newDoc.dom.createElement("h1");
        title.textContent = titleElement?.textContent.trim() ?? "";
        newDoc.content.appendChild(title);
    }
}
