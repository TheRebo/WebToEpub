import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import { Imgur } from "../runtime";

/*
  parses imgur galleries
*/

parserFactory.register("imgur.com", () => new ImgurParser());

parserFactory.registerUrlRule(
    (url: string) => Imgur.isImgurHostName(util.extractHostName(url).toLowerCase()),
    () => new ImgurParser(),
);

export class ImgurParser extends Parser {
    constructor() {
        super();
    }

    override findContent(dom: Document) {
        return Imgur.convertGalleryToConventionalForm(dom);
    }
}
