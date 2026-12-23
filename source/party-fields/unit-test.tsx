// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { PartyFields, partyRefusalField } from "@sharadox/party-web-library/party-fields";
import { readPartyForm } from "@sharadox/party-web-library/party-form-read";
import type { Party } from "@sharadox/party-web-library/party/type";

afterEach(cleanup);

const formOf = (container: HTMLElement) => new FormData(container.querySelector("form")!);

test("a new party's fields start empty, with the default roles, country and language", () => {
  const { container } = render(
    <form>
      <PartyFields locale="en" defaultRoles={["client"]} />
    </form>,
  );
  expect(screen.getByRole("textbox", { name: "Name" })).toBeTruthy();
  expect((screen.getByRole("checkbox", { name: "Client" }) as HTMLInputElement).checked).toBe(true);
  expect((screen.getByRole("checkbox", { name: "Supplier" }) as HTMLInputElement).checked).toBe(false);
  const form = formOf(container);
  expect(form.get("kind")).toBe("person");
  expect(form.get("language")).toBe("pt");
  expect(form.get("country")).toBe("PT");
  expect(form.get("tax-country")).toBe("PT");
});

test("an edited party's fields hold its values, in Portuguese", () => {
  const party: Party = {
    id: "p",
    name: "Hotel Sol",
    kind: "company",
    roles: ["supplier"],
    taxNumber: { countryCode: "ES", value: "B12345678" },
    emails: ["a@example.com", "b@example.com"],
    telephones: ["+351289000000"],
    addresses: [
      {
        id: "a",
        line1: "Rua 1",
        line2: "Loja B",
        postalCode: "8000-100",
        locality: "Faro",
        countryCode: "PT",
        billing: true,
      },
    ],
    language: "en",
    accountId: null,
    contactPersons: [],
    companies: [],
    notes: [],
    createdAt: new Date(),
  };
  const { container } = render(
    <form>
      <PartyFields locale="pt" party={party} languages={["en", "pt"]} />
    </form>,
  );
  expect(screen.getByRole("textbox", { name: "Nome" })).toBeTruthy();
  expect(readPartyForm(formOf(container))).toEqual({
    name: "Hotel Sol",
    kind: "company",
    roles: ["supplier"],
    emails: ["a@example.com", "b@example.com"],
    telephones: ["+351289000000"],
    taxNumber: { countryCode: "ES", value: "B12345678" },
    addresses: [
      { line1: "Rua 1", line2: "Loja B", postalCode: "8000-100", locality: "Faro", countryCode: "PT", billing: true },
    ],
    language: "en",
  });
});

test("a refusal shows on the field it is about, and on none when it is about none", () => {
  expect(partyRefusalField("tax-number-taken")).toBe("tax-number");
  expect(partyRefusalField("address-invalid")).toBe("line-1");
  expect(partyRefusalField("party-in-use")).toBeNull();
  const { rerender } = render(
    <form>
      <PartyFields locale="pt" refusal={{ reason: "telephone-invalid" }} />
    </form>,
  );
  const telephones = screen.getByRole("textbox", { name: "Telefones" });
  expect(telephones.getAttribute("aria-invalid")).toBe("true");
  rerender(
    <form>
      <PartyFields locale="pt" refusal={{ reason: "party-in-use" }} />
    </form>,
  );
  expect(screen.queryByRole("alert")).toBeNull();
});
