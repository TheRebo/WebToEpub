import { util } from "../util";
import { parserFactory } from "../registry";
import { MadaraParser } from "./MadaraParser";

parserFactory.register("manhwaden.com", () => new ManhwadenParser());

export class ManhwadenParser extends MadaraParser {
    constructor() {
        super();
    }

    override preprocessRawDom(webPageDom: Document) {
        if (webPageDom.documentElement !== null) {
            util.removeChildElementsMatchingSelector(webPageDom.documentElement, "img:not([src])");
        }
    }
}
