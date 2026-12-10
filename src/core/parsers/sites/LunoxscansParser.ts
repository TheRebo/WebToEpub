import { parserFactory } from "../registry";
import { MadaraParser } from "./MadaraParser";

parserFactory.register("lunoxscans.com", () => new LunoxscansParser());

/**
 * Parser for http://lunoxscans.com/.
 */
export class LunoxscansParser extends MadaraParser {
    /**
     * @override
     * @param { Document } dom
     */
    override async getChapterUrls(dom: Document) {
        const found = dom.querySelectorAll<HTMLAnchorElement>(
            "a.lunox-chapter-item:not(:has(svg.lunox-chapter-lock))",
        );

        return Array.from(found, (anchor) => {
            return {
                sourceUrl: anchor.href,
                title: anchor.querySelector(".lunox-chapter-name")?.textContent.trim() ?? "",
            };
        }).reverse();
    }

    /**
     * @override
     * @param { HTMLElement } dom
     */
    override removeUnwantedElementsFromContentElement(dom: Element) {
        /** @type { NodeListOf<HTMLSpanElement> } */
        const suspects = dom.querySelectorAll("p:first-of-type, p:last-of-type");

        [...suspects]
            .filter((suspect) => suspect.textContent.includes("Lunox"))
            .forEach((suspect) => suspect.remove());
        super.removeUnwantedElementsFromContentElement(dom);
    }

    /**
     * @override
     * @param { Document } dom
     */
    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".post-title");
    }
}
