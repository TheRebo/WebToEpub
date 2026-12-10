import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";

parserFactory.register("xbanxia.cc", () => new XbanxiaParser());

export class XbanxiaParser extends Parser {
    constructor() {
        super();
    }

    override async getChapterUrls(dom: Document) {
        const chapterList = dom.querySelector("#content-list > div.book-list.clearfix > ul");
        return util.hyperlinksToChapterList(chapterList);
    }

    override findContent(dom: Document) {
        return dom.querySelector("#nr1");
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("#nr_title");
    }

    override extractTitleImpl(dom: Document) {
        return dom.querySelector(".book-describe h1");
    }

    override extractAuthor(dom: Document) {
        const authorLink = dom.querySelector(".book-describe a[href*='/author/']");
        return authorLink?.textContent ?? super.extractAuthor(dom);
    }

    override extractLanguage() {
        return "zh";
    }

    override extractSubject(dom: Document) {
        return this.extractLabeledValue(dom, ["类型", "類型"]);
    }

    override extractDescription(dom: Document) {
        const description = dom.querySelector(".describe-html");
        return description?.textContent?.trim() ?? "";
    }

    override findCoverImageUrl(dom: Document) {
        const image = dom.querySelector<HTMLImageElement>(
            "#content-list > div.book-intro.clearfix > div.book-img img",
        );
        return image?.getAttribute("data-original") ?? image?.src ?? null;
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "script, span");
        super.removeUnwantedElementsFromContentElement(element);
    }

    extractLabeledValue(dom: Document, labels: string[]) {
        const paragraphs = [...dom.querySelectorAll(".book-describe p")];
        for (const paragraph of paragraphs) {
            const text = paragraph.textContent?.replace(/\s+/g, " ").trim();
            if (text == null) {
                continue;
            }

            for (const label of labels) {
                const match = text.match(new RegExp(String.raw`^${label}[：:︰]\s*(.+)$`));
                if (match != null) {
                    return (match[1] ?? "").trim();
                }
            }
        }

        return "";
    }
}
