// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { PartyForm } from "@sharadox/party-web-library/party-form";
import type { PartyFormProperties } from "@sharadox/party-web-library/party-form/type";

afterEach(cleanup);

const form = (properties: Partial<PartyFormProperties>) => (
  <ToastProvider label="Communications" dismissLabel="Dismiss">
    <PartyForm locale="en" onCreate={vi.fn(async () => null)} {...properties} />
  </ToastProvider>
);

test("creates the party typed, says so, and empties the form", async () => {
  const onCreate = vi.fn(async () => null);
  render(form({ onCreate, defaultRoles: ["client"], title: "Add Client" }));
  expect(screen.getByRole("heading", { name: "Add Client" })).toBeTruthy();
  const name = screen.getByRole("textbox", { name: "Name" }) as HTMLInputElement;
  fireEvent.change(name, { target: { value: "Ana Silva" } });
  fireEvent.change(screen.getByRole("textbox", { name: "Emails" }), { target: { value: "ana@example.com" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Create" })));
  expect(onCreate).toHaveBeenCalledWith({
    name: "Ana Silva",
    kind: "person",
    roles: ["client"],
    emails: ["ana@example.com"],
    telephones: [],
    language: "pt",
  });
  expect(screen.getByText("Created.")).toBeTruthy();
  expect(name.value).toBe("");
});

test("keeps what was typed and says why when refused, in Portuguese", async () => {
  const onCreate = vi.fn(async () => ({ reason: "tax-number-taken" }));
  render(form({ onCreate, locale: "pt" }));
  expect(screen.getByRole("heading", { name: "Adicionar Entidade" })).toBeTruthy();
  const name = screen.getByRole("textbox", { name: "Nome" }) as HTMLInputElement;
  fireEvent.change(name, { target: { value: "Ana" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Criar" })));
  // On the Tax Number field, and as a notification.
  expect(screen.getAllByText("Outra entidade tem esse NIF.")).toHaveLength(2);
  expect(name.value).toBe("Ana");
});

test("defaultKind starts the Kind: a supplier as a Company", async () => {
  const onCreate = vi.fn(async () => null);
  render(form({ onCreate, defaultRoles: ["supplier"], defaultKind: "company" }));
  expect(screen.getByRole("combobox", { name: "Kind" }).textContent).toContain("Company");
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Têxteis Lda" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Create" })));
  expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ name: "Têxteis Lda", kind: "company" }));
});

test("with no Kind to start from, it must be chosen: Create says so at the field, and sends once chosen", async () => {
  const onCreate = vi.fn(async () => null);
  render(form({ onCreate, defaultRoles: ["client"], defaultKind: null }));
  const kind = screen.getByRole("combobox", { name: "Kind" });
  expect(kind.textContent).toContain("Choose a Kind");
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Ana Silva" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Create" })));
  expect(onCreate).not.toHaveBeenCalled();
  expect(screen.getByRole("alert").textContent).toBe("Choose whether it is a person or a company.");
  fireEvent.click(kind);
  fireEvent.click(screen.getByRole("option", { name: "Person" }));
  expect(screen.queryByRole("alert")).toBeNull();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Create" })));
  expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ name: "Ana Silva", kind: "person" }));
});

test("the Kind's words in Portuguese", async () => {
  render(form({ locale: "pt", defaultKind: null }));
  expect(screen.getByRole("combobox", { name: "Tipo" }).textContent).toContain("Escolha um Tipo");
  fireEvent.change(screen.getByRole("textbox", { name: "Nome" }), { target: { value: "Ana" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Criar" })));
  expect(screen.getByRole("alert").textContent).toBe("Escolha se é uma pessoa ou uma empresa.");
});

test("a tax number another party has shows on the Tax Number field and as a notification, everything typed kept", async () => {
  const onCreate = vi.fn(async (): Promise<{ reason: string } | null> => ({ reason: "tax-number-taken" }));
  render(form({ onCreate }));
  fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Ana" } });
  const taxNumber = screen.getByRole("textbox", { name: "Tax Number" }) as HTMLInputElement;
  fireEvent.change(taxNumber, { target: { value: "501964843" } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Create" })));
  expect(taxNumber.value).toBe("501964843");
  expect(taxNumber.getAttribute("aria-invalid")).toBe("true");
  const said = screen.getAllByRole("alert").map((alert) => alert.textContent);
  // On the field, and as a notification.
  expect(said.filter((text) => text === "Another party has that tax number.")).toHaveLength(2);
  // Sent again and done: the field is no longer marked.
  onCreate.mockImplementation(async () => null);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Create" })));
  expect(taxNumber.getAttribute("aria-invalid")).toBeNull();
});
