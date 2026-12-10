import { util } from "../util";
import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("midnightrambles.in", () => new MidnightramblesParser());

export class MidnightramblesParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeChildElementsMatchingSelector(element, "span[data-ez-ph-id]");
        [...element.querySelectorAll("span")]
            .filter((s) => s.id.startsWith("ezoic-"))
            .forEach((s) => s.remove());
        super.removeUnwantedElementsFromContentElement(element);
    }
}
