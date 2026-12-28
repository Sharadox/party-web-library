import type { PartyKind, PartyRole } from "@sharadox/party-web-library/party/type";

/** Every kind of Party. */
export const PARTY_KINDS: readonly PartyKind[] = ["person", "company"];

/** Every role a Party may have, in the order screens show them. */
export const PARTY_ROLES: readonly PartyRole[] = ["client", "supplier", "referrer"];

/** The longest Name a Party may have. */
export const PARTY_NAME_MAXIMUM_LENGTH = 200;

/** The longest note. */
export const PARTY_NOTE_MAXIMUM_LENGTH = 10_000;
