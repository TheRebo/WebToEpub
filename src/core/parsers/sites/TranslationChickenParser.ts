import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("translationchicken.com", () => new TranslationChickenParser());

export class TranslationChickenParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override findContent(dom: Document) {
        const content = dom.querySelector("div.post-content");
        const feature = dom.querySelector("div.featured-media");
        if (content !== null && feature !== null) {
            feature.remove();
            content.insertBefore(feature, content.children[0] ?? null);
        }
        return content;
    }
}
