// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { PartyDetailCard } from "@sharadox/party-web-library/party-detail-card";
import type { PartyDetailCardProperties } from "@sharadox/party-web-library/party-detail-card/type";
import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { Party } from "@sharadox/party-web-library/party/type";

afterEach(cleanup);

const ANA: Party = {
  id: "p",
  name: "Ana Silva",
  kind: "person",
  roles: ["client"],
  taxNumber: null,
  emails: ["ana@example.com"],
  telephones: [],
  addresses: [],
  language: "pt",
  accountId: null,
  contactPersons: [],
  companies: [],
  notes: [],
  createdAt: new Date(),
};

const card = (properties: Partial<PartyDetailCardProperties>) => (
  <ToastProvider label="Communications" dismissLabel="Dismiss">
    <PartyDetailCard locale="en" party={Promise.resolve(ANA)} onSave={vi.fn(async () => null)} {...properties} />
  </ToastProvider>
);

test("while the party is on its way: the card and a disabled Edit at once, a skeleton for the details", () => {
  render(card({ party: new Promise(() => {}) }));
  expect(screen.getByRole("heading", { name: "Details" })).toBeTruthy();
  expect((screen.getByRole("button", { name: "Edit" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole("status", { name: "Loading…" })).toBeTruthy();
});

test("the details read-only; Edit, Save shows the change at once; a refusal brings the form back with its reason", async () => {
  const onSave = vi.fn(async (update: { emails?: string[] }) =>
    update.emails?.includes("bad") ? { reason: "email-invalid" } : null,
  );
  await act(async () => render(card({ onSave })));
  expect(screen.getByRole("heading", { name: "Ana Silva" })).toBeTruthy();
  expect(screen.getByText("ana@example.com")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Emails" }), { target: { value: "ana.silva@example.com" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Tax Number" }), { target: { value: "501964843" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      partyId: "p",
      emails: ["ana.silva@example.com"],
      taxNumber: { countryCode: "PT", value: "501964843" },
    }),
  );
  expect(screen.getByText("ana.silva@example.com")).toBeTruthy();
  expect(screen.getByText("Saved.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Emails" }), { target: { value: "bad" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  // On the Emails field and as a notification, never also under the form.
  expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual([
    "One of the emails isn't an email.",
    "One of the emails isn't an email.",
  ]);
  expect(screen.getByRole("textbox", { name: "Emails" }).getAttribute("aria-invalid")).toBe("true");
});

test("a change without a tax number or a language shows them as none", async () => {
  await act(async () =>
    render(card({ onSave: vi.fn((): Promise<ScreenAnswer> => new Promise(() => {})), languages: [] })),
  );
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(screen.getAllByText("None").length).toBeGreaterThan(1);
});

test("an edit refused for one field shows on that field and as a notification", async () => {
  const onSave = vi.fn(async (): Promise<ScreenAnswer> => ({ reason: "tax-number-taken" }));
  await act(async () => render(card({ onSave })));
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Tax Number" }), { target: { value: "501964843" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  const taxNumber = screen.getByRole("textbox", { name: "Tax Number" }) as HTMLInputElement;
  expect(taxNumber.value).toBe("501964843");
  expect(taxNumber.getAttribute("aria-invalid")).toBe("true");
  const form = taxNumber.closest("form")!;
  // Once on its field, never again under the form.
  expect(within(form).getAllByText("Another party has that tax number.")).toHaveLength(1);
  const notifications = screen.getAllByRole("alert").filter((alert) => !form.contains(alert));
  expect(notifications.map((alert) => alert.textContent)).toEqual(["Another party has that tax number."]);
  // Saved once changed: the field is no longer marked.
  onSave.mockImplementation(async () => null);
  fireEvent.change(taxNumber, { target: { value: "" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  expect(screen.getByRole("textbox", { name: "Tax Number" }).getAttribute("aria-invalid")).toBeNull();
});
