# @sharadox/party-web-library

Parties for web applications: the people and companies a business deals with (clients, suppliers, referrers), and the
link between a Party and an Account.

- **One kind of party:** a person or a company, with one Name (as in the account system), any of the roles client,
  supplier and referrer, a tax number, emails (the first the main one), telephones (E.164), addresses (one the billing
  address), a language for its emails, staff's notes, and, for a company, its contact persons.
- **Clients before Accounts:** a party exists long before its person ever signs in. When they do, with a verified email
  the party has, `linkPartyOnSignIn` links them; the account system is injected (`readVerifiedEmails`), so this library
  doesn't depend on it.
- **The Database rules:** Postgres tables built with `@sharadox/database-web-library`'s helpers: UUIDv7 ids, the audit
  columns on every table, one table per type (`party_person`, `party_company`: exactly one, checked at commit), presence
  tables for optional values, triggers refusing impossible combinations.
- **Agent-first:** every action is a declared operation (`createPartyOperations`) with zod schemas, for an
  application's API, server actions, OpenAPI and `llms.txt`.
- **Screens:** a party's card, a paged table, the form that adds one, its editable details, its Account link and its
  notes, in English and Portuguese, made of `@sharadox/interface-web-library`'s pieces.

## Install

```sh
pnpm add @sharadox/party-web-library
pnpm add -D @electric-sql/pglite   # for createTestPartyDatabase in tests
```

The screens need React 19 and Next.js (they are client components with `next/link`); everything else runs on the
server with Kysely.

## Configuration

Nothing to set. Where the tables go and what they reference is given to `migrateParty`:

| Option         | Default                       | Meaning                                                       |
| -------------- | ----------------------------- | ------------------------------------------------------------- |
| `schema`       | `platform`                    | The schema of the tables (made when missing)                  |
| `accountTable` | `account.account`             | The accounts' table, which `party_account` references         |
| `actorTable`   | `account.application_account` | Whoever acts, which the audit columns `created_by`… reference |

Give the same options every time: the migrations are checksummed. Who acts is the transaction setting
`<schema>.actor` (`select set_config('platform.actor', $1, true)`), read by the audit trigger; unset means a system job.
The functions run with the schema first in the connection's search path (`createDatabase({ schema: "platform" })`).

## Example

```ts
import { migrateParty } from "@sharadox/party-web-library/party-migrate";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkPartyOnSignIn } from "@sharadox/party-web-library/party-sign-in-link";

await migrateParty(database); // a deploy step

const partyId = await createParty(
  database,
  { name: "Ana Silva", kind: "person", roles: ["client"], emails: ["ana@example.com"], telephones: ["912 345 678"] },
  { callingCode: "351" },
);

// On a signed-in Account's requests, until it has its party:
const link = await linkPartyOnSignIn(database, {
  accountId,
  readVerifiedEmails: (id) => readVerifiedEmails(accountDatabase, id),
});
if (link.outcome === "linked") await sendYourWorkIsHere(accountId);
if (link.outcome === "ambiguous") await askStaffToChoose(accountId, link.partyIds);
```

## Tables

All in the schema given (`platform`), each with `id` (UUIDv7) and `created_at`, `created_by`, `last_updated_at`,
`last_updated_by`; foreign keys `ON DELETE CASCADE`.

| Table                                              | Columns                                                        | Rule                                                                    |
| -------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `party`                                            | `name` (trimmed, 1–200)                                        | Exactly one of `party_person`, `party_company`, checked at commit       |
| `party_person`, `party_company`                    | `party_id` (unique)                                            | The type                                                                |
| `party_client`, `party_supplier`, `party_referrer` | `party_id` (unique)                                            | The roles, any of them                                                  |
| `party_tax_number`                                 | `party_id` (unique), `country_code`, `value`                   | Unique per country                                                      |
| `party_email`                                      | `party_id`, `address` (lowercase)                              | Once per party; a party with emails has exactly one `party_email_main`  |
| `party_email_main`                                 | `party_email_id` (unique), `party_id` (unique)                 | An email of the same party (composite key)                              |
| `party_telephone`                                  | `party_id`, `value` (E.164)                                    | Once per party                                                          |
| `address`, `address_line_2`                        | `line_1`, `postal_code`, `locality`, `country_code`; `value`   | Other libraries may point at an address; unused ones are swept          |
| `party_address`                                    | `party_id`, `address_id` (unique)                              |                                                                         |
| `party_billing_address`                            | `party_id` (unique), `address_id` (unique)                     | One of the party's own addresses (composite key)                        |
| `party_note`                                       | `party_id`, `text` (1–10,000)                                  |                                                                         |
| `party_language`                                   | `party_id` (unique), `language_identifier` (BCP 47, lowercase) | The emails' language until the party has an Account                     |
| `party_account`                                    | `party_id` (unique), `account_id` (unique) → `accountTable`    | Deleting the Account deletes only the link                              |
| `party_contact_person`                             | `company_party_id`, `person_party_id` (unique pair)            | A company to a person, checked at commit (a type switch can't break it) |

## API

Each export has its own entry point (`@sharadox/party-web-library/<name>`). Functions take a `Kysely<PartyDatabase>` and
throw `PartyRefusal` (with a `reason`) when they refuse; anything else thrown is a crash.

### Database

- **`party-migration`** `createPartyMigrations(options?)` → `Migration[]`; `PARTY_MIGRATION_TABLE`
  (`party_migration`); `PARTY_TABLES` (every table it makes). Type `PartyMigrationOptions`.
- **`party-migrate`** `migrateParty(database, options?)` → names applied: creates the schema when missing and applies
  the migrations there, forward only, behind a lock, then puts the connection's search path back.
- **`party-database`** (types) `PartyDatabase` and each table's row type.
- **`test-party-database`** `createTestPartyDatabase()` → `{ database, close, createAccount, createActor, deleteAccount }`:
  PGlite in memory with the tables in `platform` and stand-ins for `account.account` and
  `account.application_account`, for tests.

### Parties

- **`party-create`** `createParty(database, input: PartyInput, options?)` → id. Refusals: `name-invalid`,
  `email-invalid`, `telephone-invalid`, `tax-number-invalid`, `tax-number-taken`, `address-invalid`,
  `billing-address-invalid`, `language-invalid`, `contact-person-invalid`.
- **`party-read`** `readParty(database, partyId)` → `Party | null`.
- **`party-list`** `listParties(database, { role?, search?, cursor?, limit? })` → `Page<PartySummary>`: alphabetical,
  100 a page at most, `search` matching every word in the Name, an email or the tax number.
- **`party-update`** `updateParty(database, update: PartyUpdate, options?)`: what is given replaces what was there (a
  list as a whole, `null` removes); a changed address gets a new row. Refusals: `party-missing` and create's.
- **`party-delete`** `deleteParty(database, partyId)`. Refusals: `party-missing`, `party-in-use` (another library's
  row restricts it).
- **`party-merge`** `mergeParties(database, { partyId, mergedPartyId })`: the duplicate's details, notes, Account link
  and every other table's reference to it (any foreign key to `party`, in any schema) move to the kept party. Refusals:
  `merge-same`, `party-missing`, `merge-conflict`.
- **`party-note-add`** `addPartyNote(database, { partyId, text })` → id; **`party-note-delete`**
  `deletePartyNote(database, { partyId, noteId })`. Refusals: `note-invalid`, `party-missing`, `note-missing`.
- **`address-unused-delete`** `deleteUnusedAddresses(database)` → how many: the addresses nothing points at (a daily
  job).
- **`party-detail-write`** `writePartyDetails(transaction, partyId, details, options?)`: what create and update use.
- **`party-summary-select`** `selectPartySummaries(database)`, `toPartySummary(row)`.
- **`reference-list`** `listReferences(database, "party" | "address", excluded)` → the foreign keys other tables have
  to it.

### Accounts

- **`party-sign-in-link`** `linkPartyOnSignIn(database, { accountId, readVerifiedEmails })` →
  `{ outcome: "already-linked" | "linked", partyId } | { outcome: "ambiguous", partyIds } | { outcome: "none" }`:
  links the one party without an Account that has one of the Account's verified emails.
- **`party-link`** `linkParty(database, { partyId, accountId })` (staff). Refusals: `party-missing`, `party-linked`,
  `account-taken`.
- **`party-unlink`** `unlinkParty(database, partyId)`.
- **`account-party-read`** `readAccountParty(database, accountId)` → party id or null: what a client's pages are
  scoped to.

### Values

- **`party-name-normalize`** `normalizePartyName`, **`email-normalize`** `normalizeEmail`, **`telephone-normalize`**
  `normalizeTelephone(value, { callingCode? })` (E.164; `00` → `+`), **`tax-number-normalize`** `normalizeTaxNumber`
  (the Portuguese NIF's check digit), **`address-normalize`** `normalizeAddress` (a Portuguese postal code as
  `0000-000`), **`language-normalize`** `normalizeLanguage`.
- **`party`** `PARTY_KINDS`, `PARTY_ROLES`, `PARTY_NAME_MAXIMUM_LENGTH`, `PARTY_NOTE_MAXIMUM_LENGTH`; types `Party`,
  `PartySummary`, `PartyInput`, `PartyUpdate`, `PartyAddress`, `PartyNote`, `TaxNumber`, `PartyKind`, `PartyRole`.
- **`party-refusal`** `PartyRefusal`, `isPartyRefusal`; type `PartyRefusalReason`.

Database errors are read with database-web-library's `database-error-code` and transactions run in its `transaction`.

### Operations (agent-first)

**`party-operation`** `createPartyOperations(options?)` → `{ "party-list", "party-read", "party-create",
"party-update", "party-delete", "party-link", "party-unlink", "party-merge", "party-note-add", "party-note-delete" }`,
each `{ name, way, description, input, output, run(database, input) }` (zod schemas). The application's registry
serves each at `/api/<object>/<verb>`, checks the Action it chooses (a client's or a supplier's) in the operation's
`way`, parses the input, and answers a `PartyRefusal` as `{ "refused": reason }`.

```ts
const operations = createPartyOperations({ callingCode: "351" });
const create = operations["party-create"];
const { partyId } = await create.run(database, create.input.parse(body));
```

### Screens

Client components; every word in English and Portuguese (`locale`); server actions answer `ScreenAnswer` (null, or
`{ reason }`). Each card shows at once and streams its data inside its own `Suspense`.

- **`party-card`** `PartyCard({ locale, party?, href?, action? })`.
- **`party-badges`** `PartyBadges({ locale, party })`: kind, roles, Account link.
- **`party-table`** `PartyTable({ locale, parties, readPartyPage, partyHref, caption?, addAction? })`: a paged
  `DataTable`, cards on a phone, an empty state with the Add action.
- **`party-form`** `PartyForm({ locale, onCreate, title?, defaultRoles?, defaultKind?, defaultCountryCode?, languages? })`:
  `defaultKind` starts the Kind (`person` unless told; `company` for a supplier), or `null` for none, which must then
  be chosen (Create without one says so under the Kind and sends nothing). A refusal shows as a notification and on
  the field it is about (a tax number another party has, on Tax Number), everything typed kept.
- **`party-fields`** `PartyFields({ …, defaultKind?, kindError?, refusal?, onKindChange? })` (a `refusal` shows on the field it is about), `partyRefusalField(reason)` (`tax-number-taken` → `tax-number`, `email-invalid` → `emails`, `telephone-invalid` → `telephones`, `name-invalid` → `name`, `address-invalid` → `line-1`; null for none), and **`party-form-read`** `readPartyForm(form)`, `readPartyUpdate(form, party)`.
- **`party-detail-card`** `PartyDetailCard({ locale, party, onSave, … })`: read-only with Edit, Save and Cancel; a
  refusal shows as a notification and once in the form: on the field it is about, or under the form when it is about
  none.
- **`party-detail-view`** `PartyDetailView({ locale, values })`.
- **`party-account-card`** `PartyAccountCard({ locale, party, onUnlink?, hideTitle? })` (`hideTitle`: no title of its own, under a section heading that says Account).
- **`party-note-list`** `PartyNoteList({ locale, notes, onAdd, onDelete, timeZone?, hideTitle? })` (`hideTitle`: no title of its own, under a page section that says Notes, Add Note going to that section's heading row). A new note shows at once while its form
  stays open, Save showing its loader: done, the form closes; refused, it stays as typed with the refusal on the field.
  A note with the same words as one listed still goes to the server, and both show once it has it.
- **`party-words`** `PARTY_WORDS`, `say(text, locale)`, `explainPartyRefusal(refusal, locale)`.

## License

Licença de Código Aberto Sharadox (Sharadox Open Source License), versão 0.3.0. See [LICENSE.md](LICENSE.md): the
[Portuguese text](source/license/portuguese.md) is the binding one, the [English translation](source/license/english.md)
is for convenience.
