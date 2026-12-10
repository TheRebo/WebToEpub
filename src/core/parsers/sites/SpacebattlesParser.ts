import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { FetchCache } from "../runtime";

parserFactory.register("forums.spacebattles.com", () => new SpacebattlesParser());
//dead url
parserFactory.register("forums.sufficientvelocity.com", () => new SpacebattlesParser());
parserFactory.register("alternatehistory.com", () => new SpacebattlesParser());
//dead url
parserFactory.register("forum.questionablequesting.com", () => new SpacebattlesParser());
parserFactory.register("questionablequesting.com", () => new SpacebattlesParser());

export class SpacebattlesParser extends Parser {
    cache: FetchCache;
    expectedChapterUrl: string | null = null;

    constructor() {
        super();
        this.cache = new FetchCache();
        this.minimumThrottle = 50; //182 at 20
        this.expectedChapterUrl = null;
    }

    override async getChapterUrls(dom: Document) {
        const chapters = [
            ...dom.querySelectorAll<HTMLAnchorElement>("div.structItem--threadmark a"),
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
        let article = await this.fetchArticle(url);
        if (!article && this.expectedChapterUrl && this.expectedChapterUrl !== url) {
            article = await this.fetchArticle(this.expectedChapterUrl);
        }
        if (article == null) {
            throw new Error(`Can not find chapter ${url}`);
        }
        this.expectedChapterUrl = this.findExpectedNextChapter(article) ?? null;

        const newDoc = Parser.makeEmptyDocForContent(url);
        this.addTitleToChapter(newDoc, article);
        const content = article.querySelector("article.message-body");
        if (content !== null) {
            util.resolveLazyLoadedImages(content, "img.lazyload");
            newDoc.content.appendChild(content);
        }
        return newDoc.dom;
    }

    async fetchArticle(url: string) {
        const fetchedDom = await this.cache.fetch(url);
        const newUrl = new URL(url);
        const id =
            newUrl.hash.substring(1) || newUrl.href.substring(newUrl.href.lastIndexOf("/") + 1);
        let parent = fetchedDom.querySelector(`article.hasThreadmark[data-content='${id}']`);
        if (parent === null) {
            parent = fetchedDom.querySelector("#" + id)?.parentElement ?? null;
        }
        return parent;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, ".threadmarkListingHeader-icon");
    }

    findExpectedNextChapter(article: Element) {
        return article
            .querySelector("li.threadmark-nav")
            ?.querySelector<HTMLAnchorElement>("a:nth-of-type(3)")?.href;
    }

    addTitleToChapter(newDoc: { dom: Document; content: Element }, parent: Element) {
        const titleElement = parent.querySelector("span.threadmarkLabel");
        if (titleElement !== null) {
            const title = newDoc.dom.createElement("h1");
            title.textContent = titleElement.textContent.trim();
            newDoc.content.appendChild(title);
        }
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("article.threadmarkListingHeader-extraInfoChild")];
    }
}
