# Changelog

What changed in each version of `@sharadox/party-web-library`, newest first.

## 0.4.1

Documentation from its JSDoc: documentation.json, llms.txt and a short README, written by documentation-generate; a shorter agent guide.

## 0.4.0

With `hideTitle`, Add Note goes to the page section's heading row (interface SectionAction). A party's Notes keep Add Note on the heading's line (interface Card actionPlace head), never beside a note's Delete. interface-web-library 0.6.0. Then development's 0.3.14 (below) folded in.

## 0.3.15

interface-web-library 0.5.13: on a phone a card's buttons share the row even when drawn wide.

## 0.3.14

interface-web-library 0.5.12: a card's actions on one row, open lists never painted over.

## 0.3.13

One copy of each library: interface 0.5.11-development.80.

## 0.3.12

Titled cards and sections say what they are, in plain words (English and Portuguese); interface 0.5.10.

## 0.3.11

Party notes: a note added and then listed never comes back after one of two notes with the same words is deleted; interface-web-library 0.5.9 (notifications above dialogs).

## 0.3.10

Notes are known by their id, never by their words: deleting one of two notes with the same words deletes only that one. On a phone a note's Delete goes under its words instead of being cut off.

## 0.3.9

A party's refused edit shows once, on its field (or under the form) and as one notification; a note with the same words as one listed still reaches the server.

## 0.3.8

A refused Add or Edit shows on the field it is about (a tax number another party has on Tax Number, an invalid email on Emails) and as a notification.

## 0.3.7

Add Note keeps its form open while the server answers: a refused note stays as typed, the refusal on the field, instead of closing and losing it.

## 0.3.6

The Add forms' Kind is a choice: defaultKind starts it (Person unless told, Company for a supplier) or leaves it to choose (null), and Create without one says so under the Kind. Uses interface-web-library 0.5.7-development.66.

## 0.3.5

Uses the newest development builds (web-library 0.12.1-development.75, interface-web-library 0.5.5-development.59 and the libraries below them), so the Luis Pires Decor sites install one copy of each.

## 0.3.4

PartyAccountCard and PartyNoteList take hideTitle, for a page whose section heading already names them.

## 0.3.3

Uses interface-web-library 0.5.4-development.56 (and money-web-library 0.1.4-development.17, file-web-library 0.1.7-development.25 where it uses them), so the platform installs one copy of each.

## 0.3.2

interface-web-library 0.5.3: one copy.

## 0.3.1

PartyAccountCard keeps its badge as wide as its words (it stretched across the card). Moves to interface-web-library 0.5.2-development.50 (Card and EditablePanel wrap their actions on narrow screens; FilterBar wraps), the one interface build every site shares.

## 0.3.0

Database errors are read with database-web-library's `databaseErrorCode` (0.8.0); the library's own `database-error-code` export is gone.

## 0.2.0

Transactions come from database-web-library's `inTransaction` (`transaction`, 0.7.0): the own `database-transaction` module is gone (nothing outside imported it).

## 0.1.0

- Parties: people and companies, with roles (client, supplier, referrer), a tax number (the Portuguese NIF checked),
  emails (one main), telephones in E.164, addresses (one billing), a language, notes and a company's contact persons.
- Migrations built with database-web-library's schema helpers (UUIDv7 ids, audit columns, one table per type checked at
  commit), into any schema (`platform` by default), and `createTestPartyDatabase` for tests.
- Create, read, list (paged, by role, searched), update, delete, merge, notes, and the sweep of unused addresses.
- Linking a party to an Account: by staff, and on sign-in by a verified email (`linkPartyOnSignIn`, with an injected
  `readVerifiedEmails`).
- `createPartyOperations`: every action as a declared operation with zod schemas, for an application's API.
- Screens in English and Portuguese: `PartyCard`, `PartyTable`, `PartyForm`, `PartyDetailCard`, `PartyAccountCard`,
  `PartyNoteList`.
