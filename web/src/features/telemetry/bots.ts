/**
 * Search engines, link previews and automated browsers that run the page's
 * scripts and would be counted as visits. Read from the request and thrown
 * away: the browser name is never stored (ADR 0025). Cubot is a phone maker.
 */
const AUTOMATED = /(?<!cu)bot\b|crawl|spider|slurp|google-inspectiontool|googleother|facebookexternalhit|bingpreview|lighthouse|pagespeed|headless|phantom|puppeteer|playwright|selenium|python|curl|wget|node\b/i;

export const isAutomated = (userAgent: string | null): boolean => !userAgent || AUTOMATED.test(userAgent);
