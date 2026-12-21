// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { PartyTable } from "@sharadox/party-web-library/party-table";
import type { PartySummary } from "@sharadox/party-web-library/party/type";
import type { PartyTableProperties } from "@sharadox/party-web-library/party-table/type";

afterEach(cleanup);

const ANA: PartySummary = {
  id: "a",
  name: "Ana Silva",
  kind: "person",
  roles: ["client", "referrer"],
  email: "ana@example.com",
  linked: true,
};
const LOJA: PartySummary = { id: "b", name: "Loja", kind: "company", roles: [], email: null, linked: false };

const table = (properties: Partial<PartyTableProperties>) => (
  <PartyTable
    locale="en"
    parties={Promise.resolve({ items: [ANA, LOJA], nextCursor: null })}
    readPartyPage={vi.fn()}
    partyHref={({ id }) => `/en/client/${id}`}
    {...properties}
  />
);

test("shows each party, its Name a link to its page", async () => {
  await act(async () => render(table({ caption: "Clients" })));
  const link = screen.getAllByRole("link", { name: "Ana Silva" })[0]!;
  expect(link.getAttribute("href")).toBe("/en/client/a");
  expect(screen.getAllByText("Client, Referrer").length).toBeGreaterThan(0);
  expect(screen.getAllByText("ana@example.com").length).toBeGreaterThan(0);
  expect(screen.getAllByText("Company").length).toBeGreaterThan(0);
  expect(screen.getAllByText("Not Linked").length).toBeGreaterThan(0);
  expect(screen.getAllByText("Linked").length).toBeGreaterThan(0);
});

test("while the first page is on its way, skeleton rows", () => {
  render(table({ parties: new Promise(() => {}), locale: "pt" }));
  expect(screen.getAllByRole("status", { name: "A carregar Entidades…" }).length).toBeGreaterThan(0);
});

test("with none, the empty state and the way to add one", async () => {
  await act(async () =>
    render(
      table({ parties: Promise.resolve({ items: [], nextCursor: null }), addAction: <button>Add Client</button> }),
    ),
  );
  expect(screen.getByRole("heading", { name: "No Parties Yet" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Add Client" })).toBeTruthy();
});
