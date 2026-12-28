"use client";
import { Suspense, use, useMemo, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { explainPartyRefusal, PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { PartyAccountCardProperties } from "@sharadox/party-web-library/party-account-card/type";
import type { Party } from "@sharadox/party-web-library/party/type";

type Shown = Omit<PartyAccountCardProperties, "party"> & { party: Party | undefined };

/** The card, with whether an Account is linked or (on its way) a skeleton. */
function AccountView({ locale, party, onUnlink, hideTitle }: Shown) {
  const words = useMemo(
    () => ({
      done: say(PARTY_WORDS.account.unlinkDone, locale),
      failed: say(PARTY_WORDS.common.failed, locale),
      explain: (refusal: { reason: string }) => explainPartyRefusal(refusal, locale),
    }),
    [locale],
  );
  const run = useScreenAction(words);
  // Unlinking shows at once, with a loader on the button, and comes back if refused.
  const [unlinked, setUnlinked] = useState(false);
  const [pending, setPending] = useState(false);
  const linked = party?.accountId !== null && !unlinked;
  const action =
    party && linked && onUnlink ? (
      <Button
        look="secondary"
        pending={pending}
        pendingLabel={say(PARTY_WORDS.common.saving, locale)}
        onClick={async () => {
          setPending(true);
          setUnlinked(true);
          const done = await run(onUnlink);
          setPending(false);
          if (!done) setUnlinked(false);
        }}
      >
        {say(PARTY_WORDS.account.unlink, locale)}
      </Button>
    ) : undefined;
  return (
    <Card
      title={hideTitle ? undefined : say(PARTY_WORDS.field.account, locale)}
      description={party && say(linked ? PARTY_WORDS.account.linkedText : PARTY_WORDS.account.unlinkedText, locale)}
      action={action}
    >
      <div className={styles.state}>
        {party ? (
          <StatusBadge tone={linked ? "success" : "neutral"}>
            {say(linked ? PARTY_WORDS.account.linked : PARTY_WORDS.account.unlinked, locale)}
          </StatusBadge>
        ) : (
          <SkeletonValue width="10ch" label={say(PARTY_WORDS.common.loading, locale)} />
        )}
      </div>
    </Card>
  );
}

/** The card once the party is there. */
function LoadedAccount({ party, ...properties }: PartyAccountCardProperties) {
  return <AccountView {...properties} party={use(party)} />;
}

/**
 * Whether a party is linked to an Account: Linked (they see their work when signed in), or Not Linked (it links by
 * itself when they sign in with one of its emails); with `onUnlink`, an Unlink button that shows the change at once
 * and takes it back if refused.
 *
 * @example
 * <PartyAccountCard locale="en" party={readParty(database, id)} onUnlink={unlink} />
 */
export function PartyAccountCard(properties: PartyAccountCardProperties) {
  return (
    <Suspense fallback={<AccountView {...properties} party={undefined} />}>
      <LoadedAccount {...properties} />
    </Suspense>
  );
}
