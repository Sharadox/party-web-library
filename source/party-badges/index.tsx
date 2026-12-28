import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { PartyBadgesProperties } from "@sharadox/party-web-library/party-badges/type";

/**
 * What a party is, as small badges: its kind, its roles, and whether an Account is linked.
 *
 * @example
 * <PartyBadges locale="en" party={summary} />
 */
export function PartyBadges({ locale, party }: PartyBadgesProperties) {
  return (
    <span className={styles.badges}>
      <StatusBadge>{say(PARTY_WORDS.kind[party.kind], locale)}</StatusBadge>
      {party.roles.map((role) => (
        <StatusBadge key={role} tone="accent">
          {say(PARTY_WORDS.role[role], locale)}
        </StatusBadge>
      ))}
      <StatusBadge tone={party.linked ? "success" : "neutral"}>
        {`${say(PARTY_WORDS.field.account, locale)} · ${say(party.linked ? PARTY_WORDS.account.linked : PARTY_WORDS.account.unlinked, locale)}`}
      </StatusBadge>
    </span>
  );
}
