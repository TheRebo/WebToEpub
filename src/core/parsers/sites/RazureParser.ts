import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("razure.org", () => new RazureParser());

export class RazureParser extends Parser {
    constructor() {
        super();
        this.minimumThrottle = 500;
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector("#titlemove h1.entry-title");
    }

    override extractAuthor(dom: Document) {
        const authorRow = [...dom.querySelectorAll("div.tsinfo div.imptdt")].find((row) =>
            row.textContent.trim().startsWith("Author"),
        );
        const authorValue = authorRow?.querySelector("i");
        if (!authorValue) {
            return super.extractAuthor(dom);
        }
        return authorValue.textContent.split(",")[0]?.trim() ?? super.extractAuthor(dom);
    }

    override findCoverImageUrl(dom: Document) {
        return util.getFirstImgSrc(dom, "div.thumb");
    }

    override extractLanguage() {
        return "en";
    }

    override getChapterUrls(dom: Document) {
        const chapterItems = dom.querySelectorAll("#chapterlist ul.clstyle li");

        const chapters = [...chapterItems]
            .filter((li) => !(li.getAttribute("data-num") || "").includes("🔒"))
            .flatMap((li) => {
                const link = li.querySelector<HTMLAnchorElement>("div.eph-num a");
                if (link === null) {
                    return [];
                }
                const numberElement = link.querySelector("span.chapternum");
                return [
                    {
                        sourceUrl: link.href,
                        title: numberElement
                            ? numberElement.textContent.trim()
                            : link.textContent.trim(),
                    },
                ];
            });

        return chapters.reverse();
    }

    override findContent(dom: Document) {
        return dom.querySelector("#readerarea");
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, ".category-footer-messages");
        super.removeUnwantedElementsFromContentElement(element);
    }
}
