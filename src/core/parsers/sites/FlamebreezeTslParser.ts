import { Parser, NULL_TOC_PROGRESS, type TocProgress, type Chapter } from "../parser";
import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";

parserFactory.register("flamebreezetsl.com", () => new FlamebreezeTslParser());

export class FlamebreezeTslParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document, chapterUrlsUI: TocProgress = NULL_TOC_PROGRESS) {
        let chapters: Chapter[] = [];
        const grid = dom.querySelector("div.eb-post-grid-wrapper");
        if (!grid) {
            // Fallback for regular parsing if grid is not found
            const anchors = [
                ...dom.querySelectorAll<HTMLAnchorElement>(
                    "div.ebpg-entry-wrapper h2.ebpg-entry-title a",
                ),
            ];
            return anchors.map((a) => ({
                sourceUrl: a.href,
                title: a.textContent.trim(),
                newArc: null,
            }));
        }

        const queryDataStr = grid.getAttribute("data-querydata");
        const attributesStr = grid.getAttribute("data-attributes");
        if (!queryDataStr || !attributesStr) {
            return [];
        }

        let page = 1;
        let hasMore = true;
        while (hasMore) {
            const body = {
                query_data: queryDataStr,
                attributes: attributesStr,
                query_param_string: "",
                pageNumber: page,
            };

            const url = new URL("/wp-json/essential-blocks/v1/queries?_locale=user", dom.baseURI)
                .href;
            const response = await HttpClient.fetchJson(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(body),
            });

            if (!response.json) {
                hasMore = false;
                break;
            }

            const htmlString = response.json;
            if (typeof htmlString !== "string") {
                hasMore = false;
                break;
            }

            // Create a temp DOM to parse the HTML string
            const tempDom = new DOMParser().parseFromString(htmlString, "text/html");
            const anchors = [
                ...tempDom.querySelectorAll<HTMLAnchorElement>("a.ebpg-grid-post-link"),
            ];
            if (anchors.length === 0) {
                hasMore = false;
                break;
            }

            const partialList = anchors.map((a) => ({
                sourceUrl: a.href,
                title: a.textContent.trim(),
                newArc: null,
            }));
            chapterUrlsUI.showTocProgress(partialList);
            chapters = chapters.concat(partialList);

            page++;
        }
        return chapters;
    }

    override findContent(dom: Document) {
        return dom.querySelector(
            "div.eb-fullwidth-content-wrapper, div.entry-content, main.eb-fullwidth-container, #content main, main",
        );
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h2.wp-block-post-title, h1.entry-title, h1.ast-post-title, h1");
    }

    override extractAuthor(dom: Document) {
        const rows = [...dom.querySelectorAll("figure.wp-block-table table tr, table tr")];
        for (const row of rows) {
            const cells = row.querySelectorAll("td");
            const firstCell = cells[0];
            const secondCell = cells[1];
            if (firstCell && secondCell && firstCell.textContent.includes("Author")) {
                return secondCell.textContent.trim().replace(/\s+/g, " ");
            }
        }
        return super.extractAuthor(dom);
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector(
            "h2.wp-block-post-title, h1.entry-title, h1.ast-post-title, h1, h2",
        );
    }

    override findCoverImageUrl(dom: Document) {
        const img = dom.querySelector<HTMLImageElement>(
            "figure.wp-block-post-featured-image img, div.post-thumb img, .wp-block-post-featured-image img",
        );
        return img ? img.src : null;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            ".wp-block-navigation, .post-navigation-link-previous, .post-navigation-link-next, " +
                ".wp-block-comments, .wp-block-uagb-post-grid, #jp-relatedposts, .sharedaddy, " +
                ".wp-block-post-author, .is-position-sticky, .akismet-fields-container, " +
                "header, #masthead, .site-header, .site-branding, .header-widget-area, " +
                "figure.wp-block-post-featured-image, .uagb-heading-text, #block-44",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }

    override cleanInformationNode(node: Element) {
        const links = [...node.querySelectorAll("a")];
        for (const link of links) {
            util.flattenNode(link);
        }
        super.cleanInformationNode(node);
    }

    getInformationEpubItemChildNodes(dom: Document) {
        const nodes = [
            ...dom.querySelectorAll(
                "figure.wp-block-table, .wp-block-post-excerpt, div.entry-content p",
            ),
        ];
        return nodes.length > 0 ? nodes : [...dom.querySelectorAll("main p")];
    }
}
