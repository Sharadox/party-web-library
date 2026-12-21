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
  expect(screen.getByText("Outra entidade tem esse NIF.")).toBeTruthy();
  expect(name.value).toBe("Ana");
});
