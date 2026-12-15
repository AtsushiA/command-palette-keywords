/**
 * Command Palette Keywords Extension
 * Adds keyword support to WordPress Command Palette commands
 */

(function() {
    'use strict';

    // Wait for WordPress to be ready
    if (typeof wp === 'undefined' || !wp.data || !wp.hooks) {
        console.error('Command Palette Keywords: WordPress dependencies not loaded');
        return;
    }

    const { subscribe, select, dispatch } = wp.data;

    // Get keyword mappings from PHP
    const keywordMappings = window.commandPaletteKeywords?.mappings || {};
    const sortedMappingKeys = Object.keys(keywordMappings).sort((a, b) => b.length - a.length);
    const PARENT_MENU_SLUG_PATTERN = /^[^?]+\.php(?:\?.*)?$/;

    /**
     * Extract the file/slug from a URL for matching
     */
    function extractSlugFromUrl(url) {
        if (!url) return '';

        // Remove domain and protocol
        const urlObj = new URL(url, window.location.origin);
        const pathname = urlObj.pathname;
        const search = urlObj.search;

        // Get the file part (e.g., 'edit.php')
        const parts = pathname.split('/');
        const file = parts[parts.length - 1];

        // Combine with query string if present
        return search ? file + search : file;
    }

    /**
     * Check whether a query string changes the target screen entity/page
     */
    function hasDistinguishingQuery(queryString) {
        if (!queryString) return false;
        const params = new URLSearchParams(queryString);
        const postType = params.get('post_type');
        return Boolean(
            (postType && postType !== 'post') ||
            params.has('taxonomy') ||
            params.has('page')
        );
    }

    /**
     * Match a single slug (without parent prefix) against keyword mapping keys
     */
    function matchSingleSlug(slug) {
        if (keywordMappings[slug]) {
            return keywordMappings[slug];
        }

        const qIndex = slug.indexOf('?');
        if (qIndex !== -1) {
            const fileOnly = slug.slice(0, qIndex);
            const query = slug.slice(qIndex + 1);
            if (!hasDistinguishingQuery(query) && keywordMappings[fileOnly]) {
                return keywordMappings[fileOnly];
            }
        }

        return null;
    }

    /**
     * Match URL or WordPress menu command name (`<parent>-<child>`) against keyword mapping keys
     */
    function findKeywordsForUrl(url) {
        const slug = extractSlugFromUrl(url);
        if (!slug) return [];

        // 1. Direct match on the full slug
        const directMatch = matchSingleSlug(slug);
        if (directMatch) {
            return directMatch;
        }

        // 2. Submenu command match: WordPress registers submenus as `<parent_slug>-<submenu_slug>`
        //    Check longest keys first so specific submenu keys win over parent keys.
        for (const key of sortedMappingKeys) {
            const suffix = '-' + key;
            if (slug.endsWith(suffix)) {
                const prefix = slug.slice(0, slug.length - suffix.length);
                if (PARENT_MENU_SLUG_PATTERN.test(prefix)) {
                    return keywordMappings[key];
                }
            }

            // Also handle submenu keys followed by non-distinguishing query params (e.g. customize.php?return=...)
            if (!key.includes('?')) {
                const marker = '-' + key + '?';
                const markerIndex = slug.lastIndexOf(marker);
                if (markerIndex !== -1) {
                    const prefix = slug.slice(0, markerIndex);
                    const query = slug.slice(markerIndex + marker.length);
                    if (PARENT_MENU_SLUG_PATTERN.test(prefix) && !hasDistinguishingQuery(query)) {
                        return keywordMappings[key];
                    }
                }
            }
        }

        return [];
    }

    /**
     * Check whether a label contains a keyword.
     *
     * Keywords that start/end with an ASCII letter or digit must match on a word boundary,
     * so that "ai" does not match "Email". Japanese has no word separators, so those
     * keywords match anywhere in the label.
     */
    function labelContainsKeyword(label, keyword) {
        const needle = keyword.toLowerCase();
        if (!needle) return false;

        const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const before = /^[a-z0-9]/.test(needle) ? '(?<![a-z0-9])' : '';
        const after = /[a-z0-9]$/.test(needle) ? '(?![a-z0-9])' : '';

        return new RegExp(before + escaped + after).test(label.toLowerCase());
    }

    /**
     * Enhance commands with keywords
     */
    function enhanceCommandsWithKeywords() {
        const commandsStore = select('core/commands');
        if (!commandsStore) {
            return;
        }

        // Get all registered commands
        const commands = commandsStore.getCommands();
        const contextualCommands = commandsStore.getCommands(true);
        const allCommands = [...commands, ...contextualCommands];

        // Debug mode - set to true to enable console logs
        const DEBUG = false;

        if (DEBUG) {
            console.log('Command Palette Keywords: Processing', allCommands.length, 'commands');
        }

        // Enhance each command with keywords
        allCommands.forEach(command => {
            let matchedKeywords = [];
            let matchSource = '';

            // Try to extract URL from command name or callback
            let url = '';

            // Command name often contains the slug
            if (command.name) {
                // For commands like 'index.php', 'edit.php', etc.
                if (command.name.includes('.php')) {
                    url = command.name;
                    matchSource = 'name-direct';
                }
                // Also try to extract from core/edit-site pattern
                else if (command.name.startsWith('core/')) {
                    const slug = command.name.replace('core/', '');
                    // Try to find a match in mappings
                    for (const [key, keywords] of Object.entries(keywordMappings)) {
                        if (key.includes(slug) || slug.includes(key.replace('.php', ''))) {
                            matchedKeywords = keywords;
                            matchSource = 'name-pattern';
                            break;
                        }
                    }
                }
            }

            // Find keywords based on URL
            if (url && matchedKeywords.length === 0) {
                matchedKeywords = findKeywordsForUrl(url);
                if (matchedKeywords.length > 0) {
                    matchSource = 'url-match';
                }
            }

            // If we couldn't find URL from name, try to infer from label
            if (matchedKeywords.length === 0 && command.label) {
                // Try to match based on label content
                for (const keywords of Object.values(keywordMappings)) {
                    if (keywords.some(kw => labelContainsKeyword(command.label, kw))) {
                        matchedKeywords = keywords;
                        matchSource = 'label-match';
                        break;
                    }
                }
            }

            // Add keywords if found (merge with existing keywords)
            if (matchedKeywords.length > 0) {
                const existingKeywords = command.keywords || [];
                const mergedKeywords = [...new Set([...existingKeywords, ...matchedKeywords])];

                // Skip re-registration if all matched keywords are already present
                if (
                    mergedKeywords.length === existingKeywords.length &&
                    mergedKeywords.every((kw, idx) => existingKeywords[idx] === kw)
                ) {
                    return;
                }

                if (DEBUG) {
                    console.log(`Adding keywords to "${command.label}" (${command.name}):`, matchedKeywords, `[${matchSource}]`);
                }

                // Re-register command with enhanced keywords
                dispatch('core/commands').registerCommand({
                    ...command,
                    keywords: mergedKeywords
                });
            }
        });
    }

    /**
     * Hook into command registration to add keywords automatically
     */
    let hasInitialized = false;
    let enhancementTimeout = null;
    let lastEnhancedCount = 0;

    function initKeywordEnhancement() {
        if (hasInitialized) return;

        // Wait for commands store to be ready
        const unsubscribe = subscribe(() => {
            const commandsStore = select('core/commands');

            if (!commandsStore) {
                return;
            }

            // Get current command count to avoid duplicate processing
            const commands = commandsStore.getCommands();
            const contextualCommands = commandsStore.getCommands(true);
            const currentCount = commands.length + contextualCommands.length;

            // Only process if command count has changed
            if (currentCount === lastEnhancedCount) {
                return;
            }

            // Store is ready, we can enhance commands
            // Use timeout to debounce multiple rapid calls
            if (enhancementTimeout) {
                clearTimeout(enhancementTimeout);
            }

            enhancementTimeout = setTimeout(() => {
                enhanceCommandsWithKeywords();
                lastEnhancedCount = currentCount;
            }, 100);
        });

        hasInitialized = true;

        // Also try to enhance immediately if store is already available
        if (select('core/commands')) {
            setTimeout(() => {
                enhanceCommandsWithKeywords();
                const commandsStore = select('core/commands');
                if (commandsStore) {
                    const commands = commandsStore.getCommands();
                    const contextualCommands = commandsStore.getCommands(true);
                    lastEnhancedCount = commands.length + contextualCommands.length;
                }
            }, 500);
        }
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initKeywordEnhancement);
    } else {
        initKeywordEnhancement();
    }

})();
