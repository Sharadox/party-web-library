import { z } from "zod";
import { isCursor } from "@sharadox/interface-web-library/page";
import {
  PARTY_KINDS,
  PARTY_NAME_MAXIMUM_LENGTH,
  PARTY_NOTE_MAXIMUM_LENGTH,
  PARTY_ROLES,
} from "@sharadox/party-web-library/party";
import { createParty } from "@sharadox/party-web-library/party-create";
import { deleteParty } from "@sharadox/party-web-library/party-delete";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { listParties } from "@sharadox/party-web-library/party-list";
import { mergeParties } from "@sharadox/party-web-library/party-merge";
import { addPartyNote } from "@sharadox/party-web-library/party-note-add";
import { deletePartyNote } from "@sharadox/party-web-library/party-note-delete";
import { readParty } from "@sharadox/party-web-library/party-read";
import { PartyRefusal } from "@sharadox/party-web-library/party-refusal";
import { unlinkParty } from "@sharadox/party-web-library/party-unlink";
import { updateParty } from "@sharadox/party-web-library/party-update";
import type { PartyOptions } from "@sharadox/party-web-library/party-detail-write/type";
import type { PartyOperation } from "@sharadox/party-web-library/party-operation/type";

const id = z.uuid();
const kind = z.enum(PARTY_KINDS);
const role = z.enum(PARTY_ROLES);
const name = z.string().max(PARTY_NAME_MAXIMUM_LENGTH * 2);
const taxNumber = z.object({ countryCode: z.string().max(4), value: z.string().max(40) });
const text = (maximum: number) => z.string().max(maximum);
const address = z.object({
  line1: text(400),
  line2: text(400).optional(),
  postalCode: text(40),
  locality: text(200),
  countryCode: text(4),
  billing: z.boolean().optional(),
});
const list = <Item extends z.ZodType>(item: Item) => z.array(item).max(50);

const summary = z.object({
  id,
  name: z.string(),
  kind,
  roles: z.array(role),
  email: z.string().nullable(),
  linked: z.boolean(),
});
const party = z.object({
  id,
  name: z.string(),
  kind,
  roles: z.array(role),
  taxNumber: taxNumber.nullable(),
  emails: z.array(z.string()),
  telephones: z.array(z.string()),
  addresses: z.array(address.extend({ id, billing: z.boolean() })),
  language: z.string().nullable(),
  accountId: id.nullable(),
  contactPersons: z.array(summary),
  companies: z.array(summary),
  notes: z.array(z.object({ id, text: z.string(), createdAt: z.date(), createdBy: id.nullable() })),
  createdAt: z.date(),
});
const details = {
  roles: list(role).optional(),
  emails: list(text(320)).optional(),
  telephones: list(text(40)).optional(),
  addresses: list(address).optional(),
  contactPersonIds: list(id).optional(),
};

/** Declares one operation, keeping its input and output types. */
const operation = <Input extends z.ZodType, Output extends z.ZodType>(declared: PartyOperation<Input, Output>) =>
  declared;

/**
 * The party operations, each declared once for an application's operation registry (its API routes, server actions,
 * OpenAPI and `llms.txt`): `party-list`, `party-read`, `party-create`, `party-update`, `party-delete`, `party-link`,
 * `party-unlink`, `party-merge`, `party-note-add` and `party-note-delete`. Each names the way of the Action it needs;
 * the application decides which Action (a client's or a supplier's), checks it, parses the input with `input`, and
 * answers a `PartyRefusal` as a refusal (`{ "refused": reason }`). `options` reads telephones typed without their
 * country (`callingCode`).
 *
 * @example
 * const operations = createPartyOperations({ callingCode: "351" });
 * const create = operations["party-create"];
 * const answer = await create.run(database, create.input.parse(body)); // { partyId }
 */
export function createPartyOperations(options: PartyOptions = {}) {
  return {
    "party-list": operation({
      name: "party-list",
      way: "read",
      description:
        "Lists parties (people and companies: clients, suppliers, referrers) a page at a time, in alphabetical order, optionally of one role or matching a search of the Name, emails and tax number.",
      input: z.object({
        role: role.optional(),
        search: text(200).optional(),
        cursor: z.string().refine(isCursor, "not a cursor").nullable().optional(),
        limit: z.number().int().min(1).max(100).optional(),
      }),
      output: z.object({ items: z.array(summary), nextCursor: z.string().nullable() }),
      run: (database, input) => listParties(database, input),
    }),
    "party-read": operation({
      name: "party-read",
      way: "read",
      description:
        "Reads one party with its kind, roles, tax number, emails (main first), telephones, addresses, language, linked Account, contact persons or companies, and notes.",
      input: z.object({ partyId: id }),
      output: party,
      run: async (database, { partyId }) => {
        const found = await readParty(database, partyId);
        if (!found) throw new PartyRefusal("party-missing");
        return found;
      },
    }),
    "party-create": operation({
      name: "party-create",
      way: "create",
      description:
        "Creates a party (a person or a company), before it has any Account: the first email is the main one, at most one address is the billing one.",
      input: z.object({
        name,
        kind,
        taxNumber: taxNumber.optional(),
        language: text(40).optional(),
        ...details,
      }),
      output: z.object({ partyId: id }),
      run: async (database, input) => ({ partyId: await createParty(database, input, options) }),
    }),
    "party-update": operation({
      name: "party-update",
      way: "write",
      description:
        "Changes a party: each value given replaces the old one (lists as a whole; null removes the tax number or the language); anything left out stays.",
      input: z.object({
        partyId: id,
        name: name.optional(),
        kind: kind.optional(),
        taxNumber: taxNumber.nullable().optional(),
        language: text(40).nullable().optional(),
        ...details,
      }),
      output: z.null(),
      run: async (database, input) => {
        await updateParty(database, input, options);
        return null;
      },
    }),
    "party-delete": operation({
      name: "party-delete",
      way: "delete",
      description:
        "Deletes a party with everything it holds; refused while a job, an order or a payment still needs it.",
      input: z.object({ partyId: id }),
      output: z.null(),
      run: async (database, { partyId }) => {
        await deleteParty(database, partyId);
        return null;
      },
    }),
    "party-link": operation({
      name: "party-link",
      way: "write",
      description:
        "Links a party to an Account, so the person signed in as that Account sees the party's work; one party per Account and one Account per party.",
      input: z.object({ partyId: id, accountId: id }),
      output: z.null(),
      run: async (database, input) => {
        await linkParty(database, input);
        return null;
      },
    }),
    "party-unlink": operation({
      name: "party-unlink",
      way: "write",
      description: "Takes a party's Account link away; both stay.",
      input: z.object({ partyId: id }),
      output: z.null(),
      run: async (database, { partyId }) => {
        await unlinkParty(database, partyId);
        return null;
      },
    }),
    "party-merge": operation({
      name: "party-merge",
      way: "write",
      description:
        "Merges a duplicate party into another: its details, notes and Account link join the kept party, and everything else that pointed at it points at the kept party; then it is deleted.",
      input: z.object({ partyId: id, mergedPartyId: id }),
      output: z.null(),
      run: async (database, input) => {
        await mergeParties(database, input);
        return null;
      },
    }),
    "party-note-add": operation({
      name: "party-note-add",
      way: "write",
      description: "Adds a note about a party.",
      input: z.object({ partyId: id, text: text(PARTY_NOTE_MAXIMUM_LENGTH * 2) }),
      output: z.object({ noteId: id }),
      run: async (database, input) => ({ noteId: await addPartyNote(database, input) }),
    }),
    "party-note-delete": operation({
      name: "party-note-delete",
      way: "write",
      description: "Deletes a note about a party.",
      input: z.object({ partyId: id, noteId: id }),
      output: z.null(),
      run: async (database, input) => {
        await deletePartyNote(database, input);
        return null;
      },
    }),
  } satisfies Record<string, PartyOperation>;
}
