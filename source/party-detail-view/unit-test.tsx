// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { PartyDetailView } from "@sharadox/party-web-library/party-detail-view";

afterEach(cleanup);

test("shows every detail, the billing address marked", () => {
  render(
    <PartyDetailView
      locale="en"
      values={{
        kind: "company",
        roles: ["client"],
        taxNumber: { countryCode: "PT", value: "501964843" },
        emails: ["a@example.com"],
        telephones: ["+351289000000"],
        addresses: [
          {
            line1: "Rua 1",
            line2: "Loja B",
            postalCode: "8000-100",
            locality: "Faro",
            countryCode: "PT",
            billing: true,
          },
          { line1: "Rua 2", postalCode: "8000-200", locality: "Faro", countryCode: "PT" },
        ],
        language: "pt",
      }}
    />,
  );
  for (const text of [
    "Company",
    "Client",
    "PT 501964843",
    "a@example.com",
    "+351289000000",
    "Portuguese",
    "Billing Address",
  ])
    expect(screen.getByText(text)).toBeTruthy();
  expect(screen.getByText(/Rua 1, Loja B, 8000-100 Faro, PT/)).toBeTruthy();
  expect(screen.getByText(/Rua 2, 8000-200 Faro, PT/)).toBeTruthy();
});

test("says None where there is nothing, and a language without words by its identifier", () => {
  const values = { kind: "person", roles: [], taxNumber: null, emails: [], telephones: [], addresses: [] } as const;
  render(
    <PartyDetailView
      locale="pt"
      values={{ ...values, roles: [], emails: [], telephones: [], addresses: [], language: null }}
    />,
  );
  expect(screen.getAllByText("Nenhum")).toHaveLength(6);
  cleanup();
  render(
    <PartyDetailView
      locale="en"
      values={{ ...values, roles: [], emails: [], telephones: [], addresses: [], language: "fr" }}
    />,
  );
  expect(screen.getByText("fr")).toBeTruthy();
});
