import { util } from "../util";
import { parserFactory } from "../registry";
import { MadaraParser } from "./MadaraParser";

parserFactory.register("manhwatop.com", () => new ManhwatopParser());

export class ManhwatopParser extends MadaraParser {
    constructor() {
        super();
    }

    override preprocessRawDom(webPageDom: Document) {
        if (webPageDom.documentElement) {
            util.resolveLazyLoadedImages(webPageDom.documentElement, ".reading-content img");
            util.removeChildElementsMatchingSelector(
                webPageDom.documentElement,
                "img[alt='ManhwaTop']",
            );
        }
    }
}
