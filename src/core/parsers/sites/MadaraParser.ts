import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";
import type { Chapter } from "../parser";

parserFactory.register("listnovel.com", () => new MadaraParser());
//dead url
parserFactory.register("readwebnovel.xyz", () => new MadaraParser());
parserFactory.register("wuxiaworld.site", () => new MadaraParser());
//dead url
parserFactory.register("pery.info", () => new MadaraParser());
parserFactory.register("morenovel.net", () => new MadaraParser());
parserFactory.register("nightcomic.com", () => new MadaraParser());
//dead url
parserFactory.register("webnovel.live", () => new MadaraParser());
//dead url
parserFactory.register("noveltrench.com", () => new MadaraParser());
parserFactory.register("mangasushi.net", () => new MadaraParser());
//dead url
parserFactory.register("mangabob.com", () => new MadaraParser());
parserFactory.register("greenztl2.com", () => new MadaraVariantParser());

parserFactory.register("indratranslations.com", () => new KdtnovelsParser());
parserFactory.register("kdtnovels.com", () => new KdtnovelsParser());

parserFactory.registerRule(
    (_url: string, dom: Document) => (MadaraParser.isMadaraTheme(dom) ? 0.6 : 0),
    () => new MadaraParser(),
);

export class MadaraParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    static isMadaraTheme(dom: Document) {
        return 0 < dom.querySelectorAll("li.wp-manga-chapter a").length;
    }

    override async getChapterUrls(dom: Document): Promise<Chapter[] | null | undefined> {
        return [...dom.querySelectorAll("li.wp-manga-chapter a:not([title])")]
            .map((a) => util.hyperLinkToChapter(a))
            .reverse();
        //if single chapter result, try MadaraVariantParser logic.
    }

    override findContent(dom: Document): Element | null {
        const content =
            dom.querySelector(".reading-content .text-left") ||
            dom.querySelector("div.reading-content");

        if (content) {
            for (const i of content.querySelectorAll("img")) {
                const data_src = i.getAttribute("data-src");
                if (
                    data_src != null &&
                    !util.isNullOrEmpty(data_src) &&
                    util.isNullOrEmpty(i.src)
                ) {
                    i.src = data_src.trim();
                }
            }
        }
        return content;
    }

    override extractAuthor(dom: Document): string | null | undefined {
        const authorLabel = dom.querySelector("div.author-content a");
        return authorLabel === null ? super.extractAuthor(dom) : authorLabel.textContent;
    }

    override extractSubject(dom: Document): string | null | undefined {
        const tags = [...dom.querySelectorAll("div .genres-content [rel='tag']")];
        return tags.map((e) => e.textContent.trim()).join(", ");
    }

    override extractDescription(dom: Document): string | null | undefined {
        const descriptionElement = dom.querySelector(".summary__content");
        return descriptionElement === null ? "" : descriptionElement.textContent.trim();
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "div.addtoany_share_save_container, div.code-block",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document): Element | string | null | undefined {
        return (
            dom.querySelector(
                "ol.breadcrumb li.active, .wp-manga-chapter.reading a ,h3.chapter-name",
            )?.textContent ?? null
        );
    }

    override findCoverImageUrl(dom: Document): string | null {
        return util.getFirstImgSrc(dom, "div.summary_image");
    }

    getInformationEpubItemChildNodes(dom: Document) {
        let nodes = [...dom.querySelectorAll("div.summary__content")];
        if (nodes.length === 0) {
            nodes = [...dom.querySelectorAll("div.manga-summary p")];
        }
        if (nodes.length === 0) {
            nodes = [...dom.querySelectorAll("div.excerpt-content p")];
        }
        return nodes;
    }

    override cleanInformationNode(node: Element) {
        util.removeChildElementsMatchingSelector(node, "script");
    }
}

export class MadaraVariantParser extends MadaraParser {
    override async getChapterUrls(dom: Document) {
        return [...dom.querySelectorAll("li.wp-manga-chapter a:not([title], [data-locked='1'])")]
            .map((a) => this.hyperLinkToChapter(a))
            .reverse();
    }

    hyperLinkToChapter(link: Element, newArc?: unknown) {
        const retVal = util.hyperLinkToChapter(link, newArc);
        const uri = retVal.sourceUrl;
        if (!uri || link.getAttribute("href") === "#") {
            //search for alternate URLs if typical link fails
            const dataLink = (link as HTMLElement).dataset?.link;
            if (dataLink) {
                retVal.sourceUrl = dataLink;
            } else {
                let foundUri: URL | null = null;
                [...link.attributes].forEach((attr) => {
                    try {
                        foundUri = new URL(attr.value);
                    } catch (_) {
                        //Failed to detect URL in Attribute.
                    }
                });
                if (foundUri && (foundUri as URL).href) {
                    retVal.sourceUrl = (foundUri as URL).href;
                }
            }
        }

        return retVal;
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(".main-col h1:not(.menu-title)")?.textContent ?? null;
    }
}

export class KdtnovelsParser extends MadaraParser {
    override async getChapterUrls(dom: Document) {
        let links = [...dom.querySelectorAll("li.wp-manga-chapter a:not([title])")];
        if (links.length === 0) {
            links = [...dom.querySelectorAll("#chapter-list-container a.chap-item")];
        }
        return links.map((a) => util.hyperLinkToChapter(a)).reverse();
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("#chapter-content-text");
        if (content) {
            return content;
        }
        return super.findContent(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            "button.para-comment-badge, div.story-chapter-notice",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override findChapterTitle(dom: Document) {
        let titleNode = dom.querySelector("h1#chapter-heading");
        if (titleNode) {
            return titleNode.textContent.trim();
        }
        titleNode = dom.querySelector("h3.chapter-name");
        if (titleNode) {
            return titleNode.textContent.trim();
        }
        return super.findChapterTitle(dom);
    }

    override findCoverImageUrl(dom: Document) {
        const url = util.getFirstImgSrc(dom, "div.story-cover-card");
        if (url) {
            return url;
        }
        return super.findCoverImageUrl(dom);
    }
}
