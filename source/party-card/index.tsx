import Link from "next/link";
import { Card } from "@sharadox/interface-web-library/card";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { PartyBadges } from "@sharadox/party-web-library/party-badges";
import { PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { PartyCardProperties } from "@sharadox/party-web-library/party-card/type";

/**
 * One party on a card: its Name (a link to its page with `href`), what it is (`PartyBadges`) and its main email; while
 * it is on its way, skeletons the size of its values. For a job's client, an order's supplier, a list.
 *
 * @example
 * <PartyCard locale="en" party={client} href={`/en/client/${client.id}`} />
 */
export function PartyCard({ locale, party, href, action }: PartyCardProperties) {
  if (!party)
    return (
      <Card action={action}>
        <div className={styles.party}>
          <SkeletonValue width="16ch" label={say(PARTY_WORDS.common.loading, locale)} />
          <SkeletonValue width="24ch" />
        </div>
      </Card>
    );
  return (
    <Card action={action}>
      <div className={styles.party}>
        {href ? (
          <Link className={styles.name} href={href}>
            {party.name}
          </Link>
        ) : (
          <strong className={styles.name}>{party.name}</strong>
        )}
        <PartyBadges locale={locale} party={party} />
        {party.email && <span className={styles.email}>{party.email}</span>}
      </div>
    </Card>
  );
}
