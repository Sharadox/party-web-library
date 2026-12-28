// @vitest-environment happy-dom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { PartyBadges } from "@sharadox/party-web-library/party-badges";

afterEach(cleanup);

test("shows the kind, the roles and the Account link", () => {
  render(<PartyBadges locale="en" party={{ kind: "company", roles: ["client", "supplier"], linked: true }} />);
  for (const text of ["Company", "Client", "Supplier", "Account · Linked"]) expect(screen.getByText(text)).toBeTruthy();
  cleanup();
  render(<PartyBadges locale="pt" party={{ kind: "person", roles: [], linked: false }} />);
  for (const text of ["Pessoa", "Conta · Não Associada"]) expect(screen.getByText(text)).toBeTruthy();
});
