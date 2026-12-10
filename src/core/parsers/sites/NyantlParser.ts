import { parserFactory } from "../registry";
import { WordpressBaseParser } from "./WordpressBaseParser";

parserFactory.register("nyantl.wordpress.com", () => new NyantlParser());

export class NyantlParser extends WordpressBaseParser {
    constructor() {
        super();
    }

    override findChapterTitle(dom: Document) {
        return dom.querySelector("h1.wp-block-post-title");
    }
}
