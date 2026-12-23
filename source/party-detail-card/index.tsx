"use client";
import { Suspense, use, useState } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { useToast } from "@sharadox/interface-web-library/toast";
import { PartyDetailView } from "@sharadox/party-web-library/party-detail-view";
import { PartyFields } from "@sharadox/party-web-library/party-fields";
import { readPartyUpdate } from "@sharadox/party-web-library/party-form-read";
import { explainPartyRefusal, PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { PartyDetailCardProperties } from "@sharadox/party-web-library/party-detail-card/type";
import type { Party } from "@sharadox/party-web-library/party/type";

type Shown = Omit<PartyDetailCardProperties, "party"> & { party: Party | undefined };

/** The card, with the details or (still on their way) a skeleton and a disabled Edit. */
function DetailView({ party, onSave, ...fields }: Shown) {
  const { locale } = fields;
  const { notify } = useToast();
  // The server's refusal of the last Save, shown on the field it is about and as a notification.
  const [refusal, setRefusal] = useState<ScreenAnswer>(null);
  return (
    <Card>
      <EditablePanel
        words={{
          edit: say(PARTY_WORDS.common.edit, locale),
          save: say(PARTY_WORDS.common.save, locale),
          cancel: say(PARTY_WORDS.common.cancel, locale),
          saving: say(PARTY_WORDS.common.saving, locale),
          saved: say(PARTY_WORDS.common.saved, locale),
        }}
        label={party?.name ?? say(PARTY_WORDS.party.details, locale)}
        view={
          party ? (
            <PartyDetailView locale={locale} values={party} />
          ) : (
            <SkeletonValue width="24ch" label={say(PARTY_WORDS.common.loading, locale)} />
          )
        }
        ready={party !== undefined}
        preview={(form) => <PartyDetailView locale={locale} values={readPartyUpdate(form, party!)} />}
        fields={<PartyFields {...fields} party={party} refusal={refusal} />}
        onSave={async (form) => {
          setRefusal(null);
          const answer = await onSave(readPartyUpdate(form, party!));
          setRefusal(answer);
          if (!answer) return null;
          const words = explainPartyRefusal(answer, locale);
          notify(words, "error");
          return words;
        }}
      />
    </Card>
  );
}

/** The card once the party is there. */
function LoadedDetails({ party, ...properties }: PartyDetailCardProperties) {
  return <DetailView {...properties} party={use(party)} />;
}

/**
 * A party's details on a card, headed by its Name: read-only (`PartyDetailView`) with Edit, then `PartyFields` with
 * Save and Cancel; Save shows the new values at once, marked as saving, and a refusal brings the form back with its
 * reason, on the field it is about too, and says it in a notification. The card shows at once; the details stream in.
 *
 * @example
 * <PartyDetailCard locale="en" party={readParty(database, id)} onSave={saveParty} />
 */
export function PartyDetailCard(properties: PartyDetailCardProperties) {
  return (
    <Suspense fallback={<DetailView {...properties} party={undefined} />}>
      <LoadedDetails {...properties} />
    </Suspense>
  );
}
