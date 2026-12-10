import { Parser } from "../parser";
import { util } from "../util";
import { parserFactory } from "../registry";
import {
    DefaultParserSiteSettings,
    DefaultParserUI,
    type DefaultParserLogic,
} from "../default-parser-settings";

parserFactory.registerManualSelect("Default", () => new DefaultParser());

export class DefaultParser extends Parser {
    siteConfigs: DefaultParserSiteSettings;
    logic: DefaultParserLogic | null = null;

    constructor() {
        super();
        this.siteConfigs = new DefaultParserSiteSettings();
        this.logic = null;
    }

    override getChapterUrls(dom: Document) {
        return Promise.resolve(util.hyperlinksToChapterList(dom.body));
    }

    override findContent(dom: Document) {
        const hostName = util.extractHostName(dom.baseURI);
        this.logic = this.siteConfigs.constructFindContentLogicForSite(hostName);
        return this.logic.findContent(dom);
    }

    override populateUI(dom: Document) {
        super.populateUI(dom);
        const hostname = util.extractHostName(dom.baseURI);
        // Pass the preloaded live DOM to the UI initialization
        DefaultParserUI.setupDefaultParserUI(hostname, this, dom);
    }

    override removeUnwantedElementsFromContentElement(element: Element) {
        util.removeElements(element.querySelectorAll("script[src], iframe"));
        util.removeComments(element);
        util.removeUnwantedWordpressElements(element);
        util.removeMicrosoftWordCrapElements(element);
        this.logic?.removeUnwanted(element);
    }

    override findChapterTitle(dom: Document) {
        return this.logic?.findChapterTitle(dom) ?? null;
    }
}
