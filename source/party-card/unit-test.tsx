// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { PartyCard } from "@sharadox/party-web-library/party-card";
import type { PartySummary } from "@sharadox/party-web-library/party/type";

afterEach(cleanup);

const ANA: PartySummary = {
  id: "p",
  name: "Ana Silva",
  kind: "person",
  roles: ["client"],
  email: "ana@example.com",
  linked: false,
};

test("shows the party, its Name a link to its page", () => {
  render(<PartyCard locale="en" party={ANA} href="/en/client/p" action={<button>Change</button>} />);
  expect(screen.getByRole("link", { name: "Ana Silva" }).getAttribute("href")).toBe("/en/client/p");
  expect(screen.getByText("ana@example.com")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Change" })).toBeTruthy();
});

test("without a page or an email, the Name alone", () => {
  render(<PartyCard locale="en" party={{ ...ANA, email: null }} />);
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.getByText("Ana Silva")).toBeTruthy();
  expect(screen.queryByText("ana@example.com")).toBeNull();
});

test("while on its way, skeletons said once to be loading", () => {
  render(<PartyCard locale="pt" party={undefined} />);
  expect(screen.getByRole("status", { name: "A carregar…" })).toBeTruthy();
});
