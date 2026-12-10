import { Parser } from "../parser";
import { parserFactory } from "../registry";

parserFactory.register("deviantart.com", () => new DeviantArtParser());

export class DeviantArtParser extends Parser {
    constructor() {
        super();
    }

    override getChapterUrls(dom: Document) {
        const chapters = [
            ...dom.querySelectorAll<HTMLAnchorElement>("div.folderview-art a.torpedo-thumb-link"),
        ].map(DeviantArtParser.linkToChapter);
        return Promise.resolve(chapters);
    }

    static linkToChapter(link: HTMLAnchorElement) {
        return {
            sourceUrl: link.href,
            title: link.href.split("/").pop(),
            newArc: null,
        };
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div.dev-view-deviation");
        if (content != null) {
            DeviantArtParser.removeUnwantedImages(content);
        }
        return content;
    }

    static removeUnwantedImages(content: Element) {
        const images = [...content.querySelectorAll("img")];
        if (images.length <= 1) {
            return;
        }
        const wanted = content.querySelector("img.dev-content-full") ?? images[0];
        for (const i of images) {
            i.remove();
        }
        if (wanted) {
            content.appendChild(wanted);
        }
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("div.folderview-top h1");
    }

    override extractAuthor(dom: Document) {
        const authorLabel = dom.querySelector("a.username");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }
}
