/** The languages the party screens speak. */
export type PartyLocale = "en" | "pt";

/** One text in every language of the screens. */
export type PartyText = Record<PartyLocale, string>;
