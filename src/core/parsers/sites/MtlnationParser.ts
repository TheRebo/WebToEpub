import { util } from "../util";
import { HttpClient } from "../http-client";
import { parserFactory } from "../registry";
import { UIText } from "../runtime";
import { MadaraParser } from "./MadaraParser";

parserFactory.register("mtlnation.com", () => new MtlnationParser());
HttpClient.blockedSites.add("mtlnation.com");

export class MtlnationParser extends MadaraParser {
    constructor() {
        super();
    }

    override disabled() {
        return UIText.Warning.parserDisabledNotification;
    }

    override findContent(dom: Document) {
        if (dom.querySelector("div.reading-content") === null) {
            const content = dom.querySelector(
                "div[data-position='footer']",
            )?.previousElementSibling;
            if (content != null) {
                content.className = "reading-content";
            }
        }
        return super.findContent(dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(
            element,
            ".code-block, #text-chapter-toolbar, [style='display:none;']",
        );
        super.removeUnwantedElementsFromContentElement(element);
    }
}
