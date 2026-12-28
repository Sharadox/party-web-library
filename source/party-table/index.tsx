"use client";
import { Suspense, use } from "react";
import { DataTable } from "@sharadox/interface-web-library/data-table";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { usePagedList } from "@sharadox/interface-web-library/paged-list";
import { PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import type { DataTableColumn } from "@sharadox/interface-web-library/data-table/type";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PartyTableProperties } from "@sharadox/party-web-library/party-table/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

type Shown = Omit<PartyTableProperties, "parties"> & { page: Page<PartySummary> | undefined };

/** The table, with its rows or (still on their way) skeleton rows. */
function PartyRows({ locale, page, readPartyPage, partyHref, caption, addAction }: Shown) {
  const list = usePagedList(page, readPartyPage, ({ id }) => id);
  const columns: DataTableColumn<PartySummary>[] = [
    { key: "name", label: say(PARTY_WORDS.field.name, locale), cell: ({ name }) => name },
    {
      key: "kind",
      label: say(PARTY_WORDS.field.kind, locale),
      cell: ({ kind }) => say(PARTY_WORDS.kind[kind], locale),
    },
    {
      key: "roles",
      label: say(PARTY_WORDS.field.roles, locale),
      cell: ({ roles }) => roles.map((role) => say(PARTY_WORDS.role[role], locale)).join(", "),
    },
    { key: "email", label: say(PARTY_WORDS.field.email, locale), cell: ({ email }) => email ?? "" },
    {
      key: "account",
      label: say(PARTY_WORDS.field.account, locale),
      cell: ({ linked }) => say(linked ? PARTY_WORDS.account.linked : PARTY_WORDS.account.unlinked, locale),
    },
  ];
  return (
    <DataTable
      caption={caption ?? say(PARTY_WORDS.party.parties, locale)}
      columns={columns}
      rows={list.items}
      identify={({ id }) => id}
      primary="name"
      rowHref={partyHref}
      loading={list.loading}
      sentinel={list.sentinel}
      words={{
        actions: say(PARTY_WORDS.common.actions, locale),
        loading: say(PARTY_WORDS.party.loadingParties, locale),
        sortBy: say(PARTY_WORDS.common.sortBy, locale),
        ascending: say(PARTY_WORDS.common.ascending, locale),
        descending: say(PARTY_WORDS.common.descending, locale),
      }}
      empty={
        <EmptyState
          compact
          title={say(PARTY_WORDS.party.noParties, locale)}
          description={say(PARTY_WORDS.party.noPartiesText, locale)}
          action={addAction}
        />
      }
    />
  );
}

/** The table once the first page is there. */
function LoadedParties({ parties, ...properties }: PartyTableProperties) {
  return <PartyRows {...properties} page={use(parties)} />;
}

/**
 * Parties in a table (cards on a phone): Name (a link to the party's page), Kind, Roles, Email and Account, a page at
 * a time as the list's end nears. Skeleton rows while the first page is on its way; an empty state with `addAction`
 * when there is none.
 *
 * @example
 * <PartyTable locale="en" caption="Clients" parties={listParties(database, { role: "client" })}
 *   readPartyPage={readClientPage} partyHref={({ id }) => `/en/client/${id}`} />
 */
export function PartyTable(properties: PartyTableProperties) {
  return (
    <Suspense fallback={<PartyRows {...properties} page={undefined} />}>
      <LoadedParties {...properties} />
    </Suspense>
  );
}
