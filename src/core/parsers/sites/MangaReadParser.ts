import { Parser } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("mangaread.co", () => new MangaReadParser());

export class MangaReadParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("li.wp-manga-chapter a")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
    }

    override findContent(dom: Document) {
        return Parser.findConstructedContent(dom);
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.post-title h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("div.author-content a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1");
    }

    override async fetchChapter(url: string) {
        const responseXML = (await HttpClient.wrapFetch(url)).responseXML;
        const newDoc = Parser.makeEmptyDocForContent(url);
        const imgUrls = this.makeImgUrls(responseXML);
        return this.buildPageWithImageTags(imgUrls, newDoc);
    }

    makeImgUrls(dom: Document) {
        // really, should follow the links in the <option> elements and extract the image url
        // for each page, but this makes fewer calls to mangaread.co
        const img = dom.querySelector(".wp-manga-chapter-img");
        const options = [
            ...(dom.querySelector("select#single-pager")?.querySelectorAll("option") ?? []),
        ];
        let base = img?.getAttribute("data-lazy-src") ?? null;
        if (!base) {
            return [];
        }
        const index = base.lastIndexOf("/");
        base = base.substring(0, index + 1);
        const imgUrls: string[] = [];
        for (let i = 1; i <= options.length; ++i) {
            let name = "00" + i;
            name = name.substring(name.length - 3);
            imgUrls.push(base + name + ".jpg");
        }
        return imgUrls;
    }

    async buildPageWithImageTags(imgUrls: string[], newDoc: { dom: Document; content: Element }) {
        for (const u of imgUrls) {
            const img = newDoc.dom.createElement("img");
            img.src = u;
            newDoc.content.appendChild(img);
        }
        return newDoc.dom;
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        return [...dom.querySelectorAll("div.summary__content")];
    }
}
