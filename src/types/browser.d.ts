/**
 * The ambient types for the extension.
 *
 * Firefox exposes the promise-based `browser.*` namespace; Chromium exposes
 * the callback-based `chrome.*`. The `chrome` types come from the
 * `@types/chrome` package, but there is no equivalent for `browser`, so the
 * small part of it Kintsugi references as an ambient global is declared here.
 *
 * Only the members that are actually referenced are declared. A wider
 * declaration would be a lie about what the code depends on.
 */

declare namespace browser {
    /** The declarative network request namespace. */
    const declarativeNetRequest: {
        updateSessionRules(options: {
            removeRuleIds?: number[];
            addRules?: unknown[];
        }): Promise<void>;
        getSessionRules(): Promise<Array<{ id: number }>>;
    };
}
