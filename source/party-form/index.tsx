"use client";
import { useMemo, useRef, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import { PartyFields } from "@sharadox/party-web-library/party-fields";
import { readPartyForm } from "@sharadox/party-web-library/party-form-read";
import { explainPartyRefusal, PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { PartyFormProperties } from "@sharadox/party-web-library/party-form/type";

/**
 * The form that adds a party (a client before any Account, a supplier, a referrer): `PartyFields` and Create, with a
 * spinner on Create while it saves, and a notification of the result; the form empties once the party is made. With
 * `defaultKind={null}` the Kind must be chosen: Create without one says so under it and sends nothing. A refusal also
 * shows on the field it is about (a tax number another party has, on Tax Number), everything typed kept.
 *
 * @example
 * <PartyForm locale="en" defaultRoles={["client"]} onCreate={createClient} />
 */
export function PartyForm({ onCreate, title, ...fields }: PartyFormProperties) {
  const { locale } = fields;
  const form = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  // Create pressed with no Kind chosen: said under the Kind until one is.
  const [kindMissing, setKindMissing] = useState(false);
  // The server's refusal of the last Create, shown on the field it is about, everything typed kept.
  const [refusal, setRefusal] = useState<ScreenAnswer>(null);
  const words = useMemo(
    () => ({
      done: say(PARTY_WORDS.party.created, locale),
      failed: say(PARTY_WORDS.common.failed, locale),
      explain: (refusal: { reason: string }) => explainPartyRefusal(refusal, locale),
    }),
    [locale],
  );
  const run = useScreenAction(words);
  return (
    <Card title={title ?? say(PARTY_WORDS.party.add, locale)} description={say(PARTY_WORDS.party.addText, locale)}>
      <form
        ref={form}
        className={styles.form}
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          if (!data.get("kind")) {
            setKindMissing(true);
            return;
          }
          let answer = null as ScreenAnswer;
          setRefusal(null);
          setPending(true);
          const made = await run(async () => (answer = await onCreate(readPartyForm(data))));
          setPending(false);
          setRefusal(answer);
          if (made) form.current!.reset();
        }}
      >
        <PartyFields
          {...fields}
          refusal={refusal}
          onKindChange={() => setKindMissing(false)}
          {...(kindMissing ? { kindError: say(PARTY_WORDS.field.kindMissing, locale) } : {})}
        />
        <div className={styles.actions}>
          <Button type="submit" look="primary" pending={pending} pendingLabel={say(PARTY_WORDS.common.saving, locale)}>
            {say(PARTY_WORDS.party.create, locale)}
          </Button>
        </div>
      </form>
    </Card>
  );
}
