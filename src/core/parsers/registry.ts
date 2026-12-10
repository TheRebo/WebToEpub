/**
 * The parser registry.
 *
 * Selects the parser for a URL, in the same order the baseline did:
 *
 *  1. An exact host match.
 *  2. A URL rule (a predicate on the URL alone).
 *  3. A confidence rule (a predicate on the URL *and* the DOM), taking the
 *     highest confidence.
 *  4. The default parser.
 *
 * The registry is the one place that knows about all 434 parsers, so the
 * popup and the options page never need to load parser code at all.
 *
 * See ADR-0002.
 */
import type { Chapter, Parser, ParserServices } from "./parser";
import { HttpClient } from "./http-client";
import { getParserServices } from "./services-context";

export { setParserServices } from "./services-context";

/** A parser constructor. */
export type ParserConstructor = (services: ParserServices) => Parser;

/** A parser registration thunk (optionally ignoring services or URL). */
export type RegisteredParserConstructor = (servicesOrUrl?: ParserServices) => Parser;

/** A rule that tests a URL alone. */
export interface UrlRule {
    /** The predicate. */
    test: (url: string) => boolean;
    /** The parser to use. */
    constructor: ParserConstructor;
    /** A name, for the UI. */
    name?: string;
}

/** A rule that tests a URL and the page's DOM, and reports a confidence. */
export interface ConfidenceRule {
    /**
     * The predicate.
     *
     * Returns a confidence between 0 and 1. Zero means "not me".
     */
    test: (url: string, dom: Document) => number;
    /** The parser to use. */
    constructor: ParserConstructor;
    /** A name, for the UI. */
    name?: string;
}

/** A parser the user can choose by hand. */
export interface ManualParser {
    /** The name shown in the UI. */
    name: string;
    /** The parser. */
    constructor: ParserConstructor;
}

/** The registry. */
export class ParserRegistry {
    #parsers = new Map<string, ParserConstructor>();
    #urlRules: UrlRule[] = [];
    #confidenceRules: ConfidenceRule[] = [];
    #manual: ManualParser[] = [];
    #defaultConstructor: ParserConstructor | undefined;

    /** Register a parser for an exact host. */
    register(hostName: string, constructor: ParserConstructor): void {
        // Lookups lower-case the host, so registrations must too.
        const key = stripLeadingWww(hostName.toLowerCase());
        if (this.#parsers.has(key)) {
            throw new Error(`Duplicate parser registered for host name ${hostName}`);
        }
        this.#parsers.set(key, constructor);
    }

    /** Register a parser for a site that is known to be dead. */
    registerDeadSite(hostName: string, constructor: ParserConstructor): void {
        this.register(hostName, constructor);
    }

    /** Replace an existing registration. */
    reregister(hostName: string, constructor: ParserConstructor): void {
        this.#parsers.set(stripLeadingWww(hostName.toLowerCase()), constructor);
    }

    /** Register a URL rule. */
    registerUrlRule(
        test: (url: string) => boolean,
        constructor: ParserConstructor,
        name?: string,
    ): void {
        this.#urlRules.push({ test, constructor, name });
    }

    /** Register a confidence rule. */
    registerRule(
        test: (url: string, dom: Document) => number,
        constructor: ParserConstructor,
        name?: string,
    ): void {
        this.#confidenceRules.push({ test, constructor, name });
    }

    /** Register a parser the user can select by hand. */
    registerManualSelect(name: string, constructor: ParserConstructor): void {
        this.#manual.push({ name, constructor });
    }

    /** Register the fallback parser. */
    registerDefault(constructor: ParserConstructor): void {
        this.#defaultConstructor = constructor;
    }

    /** The host names that have a dedicated parser. */
    get registeredHosts(): string[] {
        return [...this.#parsers.keys()].sort();
    }

    /** The parsers the user can select by hand. */
    get manualParsers(): readonly ManualParser[] {
        return this.#manual;
    }

    /** The number of registered parsers. */
    get size(): number {
        return this.#parsers.size;
    }

    /**
     * The parser for a URL, without looking at the DOM.
     *
     * Returns `null` when no exact host or URL rule matches, so the caller
     * can decide whether to look at the DOM.
     */
    fetchByUrl(url: string): Parser | null {
        const hostName = hostNameForParserSelection(url);
        const constructor = this.#parsers.get(hostName);
        if (constructor) return this.#construct(constructor, url);

        for (const rule of this.#urlRules) {
            if (rule.test(url)) return this.#construct(rule.constructor, url);
        }
        return null;
    }

    /**
     * The parser for a URL and a DOM.
     *
     * Falls back to the default parser when nothing matches.
     */
    fetch(url: string, dom: Document): Parser | null {
        const exact = this.fetchByUrl(url);
        if (exact) return exact;

        let maxConfidence = 0;
        let best: ParserConstructor | undefined;
        for (const rule of this.#confidenceRules) {
            const confidence = rule.test(url, dom);
            if (maxConfidence < confidence) {
                maxConfidence = confidence;
                best = rule.constructor;
            }
        }
        if (best && maxConfidence > 0) return this.#construct(best, url);

        return this.#defaultConstructor ? this.#construct(this.#defaultConstructor, url) : null;
    }

    /** The parser the user selected by name. */
    manuallySelectParser(name: string): Parser | null {
        const entry = this.#manual.find((m) => m.name === name);
        return entry ? this.#construct(entry.constructor) : null;
    }

    /**
     * Instantiate a parser.
     *
     * @param constructor The parser to build.
     * @param url The URL the parser was chosen for, when there is one. The
     *   parser keeps it, so that it knows which story it is reading even when
     *   the chapters come from another host.
     */
    #construct(constructor: ParserConstructor, url?: string): Parser {
        // The constructor signature takes services; the registry injects
        // them at call time through the active context.
        const parser = constructor(getParserServices());
        if (url !== undefined) parser.storyUrl = url;
        return parser;
    }
}

/**
 * The services the registry injects.
 *
 * The services live in `services-context.ts`, because the legacy parsers
 * resolve them the same way: their constructors call `super()` with no
 * arguments.
 */

/** The host name used for parser selection. */
export function hostNameForParserSelection(url: string): string {
    let working = url;
    if (isWebArchive(url)) working = stripWebArchive(url);
    return stripLeadingWww(extractHostName(working));
}

/** Whether the URL points at the Internet Archive's web archive. */
export function isWebArchive(url: string): boolean {
    const host = extractHostName(url);
    return host.startsWith("web.archive.org") || host.startsWith("web-beta.archive.org");
}

/** Strip the Internet Archive's wrapper from a URL. */
export function stripWebArchive(url: string): string {
    const parts = url.split("://");
    return parts[2] ? `https://${parts[2]}` : url;
}

/** Strip a leading `www.` from a host name. */
export function stripLeadingWww(hostName: string): string {
    return hostName.startsWith("www.") ? hostName.substring(4) : hostName;
}

/** The host name of a URL, or an empty string. */
export function extractHostName(url: string): string {
    try {
        return new URL(url).hostname.toLowerCase();
    } catch {
        // A URL that will not parse: try a loose extraction.
        const match = /^(?:[a-z]+:)?\/\/([^/:?#]+)/i.exec(url);
        return match?.[1]?.toLowerCase() ?? "";
    }
}

/** The global parser registry populated by site parsers on module load. */
export const parserRegistry = new ParserRegistry();

/** Translate a registration thunk into a {@link ParserConstructor}. */
function toRegistryConstructor(constructor: RegisteredParserConstructor): ParserConstructor {
    return (services) => constructor(services);
}

/**
 * The factory facade site parsers register against.
 */
export class ParserFactory {
    /** The registry that registrations go to. */
    registry: ParserRegistry;

    constructor(registry: ParserRegistry = parserRegistry) {
        this.registry = registry;
    }

    /** Register a parser for a host name. */
    register(hostName: string, constructor: RegisteredParserConstructor): void {
        this.registry.register(hostName, toRegistryConstructor(constructor));
    }

    /** Register a parser for a site that is known to be dead. */
    registerDeadSite(hostName: string, constructor: RegisteredParserConstructor): void {
        this.registry.registerDeadSite(hostName, toRegistryConstructor(constructor));
    }

    /** Replace an existing registration. */
    reregister(hostName: string, constructor: RegisteredParserConstructor): void {
        this.registry.reregister(hostName, toRegistryConstructor(constructor));
    }

    /** Register a URL rule. */
    registerUrlRule(
        test: (url: string) => boolean,
        constructor: RegisteredParserConstructor,
        name?: string,
    ): void {
        this.registry.registerUrlRule(test, toRegistryConstructor(constructor), name);
    }

    /** Register a confidence rule. */
    registerRule(
        test: (url: string, dom: Document) => number,
        constructor: RegisteredParserConstructor,
        name?: string,
    ): void {
        this.registry.registerRule(test, toRegistryConstructor(constructor), name);
    }

    /** Register a parser the user can select by hand. */
    registerManualSelect(name: string, constructor: RegisteredParserConstructor): void {
        this.registry.registerManualSelect(name, toRegistryConstructor(constructor));
    }

    /** The parser for a URL, without looking at the DOM. */
    fetchByUrl(url: string): Parser | null {
        return this.registry.fetchByUrl(url);
    }

    /** The parser for a URL and a DOM, falling back to the default parser. */
    fetch(url: string, dom: Document): Parser | null {
        return this.registry.fetch(url, dom);
    }

    /** The parser the user selected by name. */
    manuallySelectParser(name: string): Parser | null {
        return this.registry.manuallySelectParser(name);
    }

    /** The parsers the user can select by hand. */
    get manualSelection(): readonly ManualParser[] {
        return this.registry.manualParsers;
    }

    /**
     * Give every chapter the parser that will fetch it.
     *
     * When chapters live on another host than the table of contents, each host
     * gets its own parser with the user preferences and state copied over.
     */
    async addParsersToPages(initialParser: Parser, webPages: Chapter[]): Promise<void> {
        const pagesByHost = new Map<string, Chapter[]>();
        const initialUrl = initialParser.state.chapterListUrl ?? "";
        const initialHostName = hostNameForParserSelection(initialUrl);

        for (const page of webPages) {
            const key = hostNameForParserSelection(page.sourceUrl);
            if (key === initialHostName) {
                page.parser = initialParser;
                continue;
            }
            const pages = pagesByHost.get(key);
            if (pages === undefined) {
                pagesByHost.set(key, [page]);
            } else {
                pages.push(page);
            }
        }

        for (const pages of pagesByHost.values()) {
            await this.assignParserToPages(pages, initialParser);
        }
    }

    /** Give a group of chapters the parser that will fetch them. */
    async assignParserToPages(webPages: Chapter[], initialParser: Parser): Promise<void> {
        const url = webPages[0]?.sourceUrl ?? "";
        if (url === "") return;
        let parser = this.fetchByUrl(url);
        if (parser === null) {
            const responseXML = (await HttpClient.wrapFetch(url)).responseXML;
            parser = this.fetch(url, responseXML);
        }

        const chosen = parser ?? initialParser;
        chosen.copyState(initialParser);
        for (const page of webPages) {
            page.parser = chosen;
        }
    }
}

/** The global parser factory instance. */
export const parserFactory = new ParserFactory();
