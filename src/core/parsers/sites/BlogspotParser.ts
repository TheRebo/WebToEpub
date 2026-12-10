import { Parser, type Chapter } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { ImageCollector } from "../image-collector";

/*
  parses *.blogspot.*
*/

parserFactory.register("sousetsuka.com", () => new BlogspotParser());

parserFactory.registerUrlRule(
    (url: string) => util.extractHostName(url).indexOf(".blogspot.") !== -1,
    () => new BlogspotParser(),
);

parserFactory.registerRule(
    // return probability (0.0 to 1.0) web page is a Blogspot page
    function (url: string, dom: Document) {
        if (util.extractHostName(url).indexOf(".blogspot.") !== -1) {
            return 1;
        }
        return BlogspotParser.findContentElement(dom) != null ? 0.5 : 0;
    },
    () => new BlogspotParser(),
);

parserFactory.registerManualSelect("Blogspot", () => new BlogspotParser());

export class BlogspotParserImageCollector extends ImageCollector {
    constructor() {
        super();
    }

    override extractWrappingUrl(element: Element) {
        const url = super.extractWrappingUrl(element);
        return this.convertToUrlOfOriginalSizeImage(url);
    }

    override convertToUrlOfOriginalSizeImage(originalUrl: string) {
        const url = new URL(originalUrl);
        if (!url.hostname.toLowerCase().includes("blogspot")) {
            return originalUrl;
        }
        const path = url.pathname.split("/");
        path[path.length - 2] = "s0";
        url.pathname = path.join("/");
        return url.href;
    }
}

export class BlogspotParser extends Parser {
    constructor() {
        super(new BlogspotParserImageCollector());
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        const menu = this.findContent(dom);
        let chapters = util.hyperlinksToChapterList(menu);
        if (0 < chapters.length) {
            return chapters;
        }
        // try "Blog Archive" links
        chapters = [...dom.querySelectorAll("ul.posts a")].map((link) =>
            util.hyperLinkToChapter(link),
        );
        return chapters.reverse();
    }

    static findContentElement(dom: Document) {
        return dom.querySelector("div.post-body") || dom.querySelector("div.pagepost div.cover");
    }

    override findContent(dom: Document): Element | null {
        return BlogspotParser.findContentElement(dom) || dom.querySelector("div.entry-content");
    }

    static findChapterTitleElement(dom: Document) {
        return dom.querySelector("h3.post-title, h1.entry-title");
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return BlogspotParser.findChapterTitleElement(dom);
    }

    findParentNodeOfChapterLinkToRemoveAt(link: Element) {
        const toRemove = util.moveIfParent(link, "span");
        return util.moveIfParent(toRemove, "div");
    }

    override findCoverImageUrl(dom: Document): string | null {
        const url = super.findCoverImageUrl(dom);
        return url != null ? this.imageCollector.convertToUrlOfOriginalSizeImage(url) : null;
    }
}
