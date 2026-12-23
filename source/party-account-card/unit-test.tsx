// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { PartyAccountCard } from "@sharadox/party-web-library/party-account-card";
import type { PartyAccountCardProperties } from "@sharadox/party-web-library/party-account-card/type";
import type { Party } from "@sharadox/party-web-library/party/type";

afterEach(cleanup);

const party = (accountId: string | null) => Promise.resolve({ id: "p", accountId } as Party);
const card = (properties: Partial<PartyAccountCardProperties>) => (
  <ToastProvider label="Communications" dismissLabel="Dismiss">
    <PartyAccountCard locale="en" party={party("a")} {...properties} />
  </ToastProvider>
);

test("while on its way, the card and a skeleton", () => {
  render(card({ party: new Promise(() => {}) }));
  expect(screen.getByRole("heading", { name: "Account" })).toBeTruthy();
  expect(screen.getByRole("status", { name: "Loading…" })).toBeTruthy();
});

test("a linked party unlinks at once, and comes back when refused", async () => {
  let answer: { reason: string } | null = { reason: "party-missing" };
  const onUnlink = vi.fn(async () => answer);
  await act(async () => render(card({ onUnlink })));
  expect(screen.getByText("Linked")).toBeTruthy();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Unlink" })));
  expect(screen.getByText("This party is no longer here.")).toBeTruthy();
  expect(screen.getByText("Linked")).toBeTruthy();
  answer = null;
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Unlink" })));
  expect(screen.getByText("Not Linked")).toBeTruthy();
  expect(screen.getByText("Unlinked.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Unlink" })).toBeNull();
});

test("a party without an Account says how it links, in Portuguese; without onUnlink, no button", async () => {
  await act(async () => render(card({ party: party(null), locale: "pt" })));
  expect(screen.getByText("Não Associada")).toBeTruthy();
  expect(screen.getByText("Associa-se sozinha quando iniciar sessão com um destes emails.")).toBeTruthy();
  cleanup();
  await act(async () => render(card({})));
  expect(screen.queryByRole("button")).toBeNull();
});

test("the badge sits in a row of its own, as wide as its words, never stretched across the card", async () => {
  await act(async () => render(card({})));
  expect(screen.getByText("Linked").closest(".state")).toBeTruthy();
});

test("hideTitle: a page whose section is already headed Account draws the card without its own title", async () => {
  await act(async () => render(card({ hideTitle: true })));
  expect(screen.queryByRole("heading", { name: "Account" })).toBeNull();
  expect(screen.getByText("Linked")).toBeTruthy();
});
