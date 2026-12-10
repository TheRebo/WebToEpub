import { Parser, type WebPage } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("sammyandpassion.com", () => new SammyAndPassionParser());

export class SammyAndPassionParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("h3.wp-block-heading");
    }

    override extractAuthor(dom: Document) {
        const authorParagraph = [...dom.querySelectorAll("p")].find((p) =>
            p.textContent.includes("Author:"),
        );
        if (!authorParagraph) {
            return super.extractAuthor(dom);
        }
        const firstLine = authorParagraph.innerHTML.split(/<br\s*\/?>/i)[0] ?? "";
        const text = firstLine.replace(/<[^>]+>/g, "");
        return text.replace(/.*Author:\s*/, "").trim();
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "figure.wp-block-image");
    }

    override getChapterUrls(dom: Document) {
        const excludedLabels = ["first chapter", "last chapter", "let's go", "lets go"];
        const linkSet = new Set();

        const links = dom.querySelectorAll<HTMLLinkElement>(
            ".wp-block-buttons a.wp-block-button__link, .wp-block-button a.wp-block-button__link",
        );

        return [...links]
            .filter((link) => {
                if (!link.href.startsWith("https://sammyandpassion.com/")) {
                    return false;
                }
                const text = link.textContent.trim().toLowerCase();
                if (excludedLabels.includes(text)) {
                    return false;
                }
                const normalizedHref = util.normalizeUrlForCompare(link.href);
                if (linkSet.has(normalizedHref)) {
                    return false;
                }
                linkSet.add(normalizedHref);
                return true;
            })
            .map((link) => ({
                sourceUrl: link.href,
                title: link.textContent.trim(),
            }));
    }

    override findContent(dom: Document) {
        return dom.querySelector("div.entry-content");
    }

    override customRawDomToContentStep(_chapter: WebPage, content: Element) {
        this.convertBackgroundImagesToImgTags(content);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".wp-block-buttons");
        super.removeUnwantedElementsFromContentElement(element);
    }

    convertBackgroundImagesToImgTags(element: Element) {
        const backgroundDivs = element.querySelectorAll(".wp-block-cover__image-background");
        backgroundDivs.forEach((div) => {
            const match = (div.getAttribute("style") || "").match(
                /background-image:\s*url\(([^)]+)\)/,
            );
            if (match?.[1]) {
                const img = div.ownerDocument.createElement("img");
                img.src = match[1].replace(/^["']|["']$/g, "");
                div.replaceWith(img);
            }
        });
    }
}
