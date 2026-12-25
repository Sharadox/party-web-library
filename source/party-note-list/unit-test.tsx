// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { Section } from "@sharadox/interface-web-library/section";
import { ToastProvider } from "@sharadox/interface-web-library/toast";
import { PartyNoteList } from "@sharadox/party-web-library/party-note-list";
import type { PartyNoteListProperties } from "@sharadox/party-web-library/party-note-list/type";
import type { PartyNote } from "@sharadox/party-web-library/party/type";

afterEach(cleanup);
// The card tells where its action sits (the interface's classes are empty here).
vi.mock("@sharadox/interface-web-library/card", async (original) => {
  const { Card } = await original<typeof import("@sharadox/interface-web-library/card")>();
  return {
    Card: (properties: Parameters<typeof Card>[0]) => (
      <div data-action-place={properties.actionPlace ?? "middle"}>
        <Card {...properties} />
      </div>
    ),
  };
});

const NOTES: PartyNote[] = [
  { id: "n1", text: "Older.", createdAt: new Date("2026-12-01T10:00:00Z"), createdBy: null },
  { id: "n2", text: "Newer.", createdAt: new Date("2026-12-02T10:00:00Z"), createdBy: "a" },
];

const list = (properties: Partial<PartyNoteListProperties>) => (
  <ToastProvider label="Communications" dismissLabel="Dismiss">
    <PartyNoteList
      locale="en"
      notes={Promise.resolve(NOTES)}
      onAdd={vi.fn(async () => null)}
      onDelete={vi.fn(async () => null)}
      timeZone="Europe/Lisbon"
      {...properties}
    />
  </ToastProvider>
);

test("while on their way, the card, a disabled Add Note and a skeleton", () => {
  render(list({ notes: new Promise(() => {}) }));
  expect(screen.getByRole("heading", { name: "Notes" })).toBeTruthy();
  expect((screen.getByRole("button", { name: "Add Note" }) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole("status", { name: "Loading…" })).toBeTruthy();
});

test("Add Note sits on the heading's line, never beside the notes' own Delete", () => {
  render(list({}));
  expect(document.querySelector("[data-action-place]")!.getAttribute("data-action-place")).toBe("head");
});

test("hideTitle: under a page section that names it, Add Note goes to that section's heading row", async () => {
  await act(async () =>
    render(
      <Section title="Notes" description="What the office knows.">
        {list({ hideTitle: true })}
      </Section>,
    ),
  );
  const head = screen.getByRole("heading", { name: "Notes" }).closest("header")!;
  expect(head.contains(screen.getByRole("button", { name: "Add Note" }))).toBe(true);
});

test("shows the notes newest first, each with its time", async () => {
  await act(async () => render(list({})));
  const texts = screen.getAllByRole("listitem").map((item) => item.querySelector("p")!.textContent);
  expect(texts).toEqual(["Newer.", "Older."]);
  expect(screen.getAllByRole("listitem")[0]!.querySelector("time")!.getAttribute("dateTime")).toBe(
    "2026-12-02T10:00:00.000Z",
  );
});

test("adds a note at once, and takes it back when refused", async () => {
  let answer: { reason: string } | null = { reason: "note-invalid" };
  const onAdd = vi.fn(async () => answer);
  await act(async () => render(list({ onAdd, notes: Promise.resolve([]), locale: "pt" })));
  expect(screen.getByText("Ainda sem notas.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar Nota" }));
  fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
  expect(screen.queryByRole("textbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Adicionar Nota" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Nota" }), { target: { value: " Ligar amanhã. " } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Guardar" })));
  expect(onAdd).toHaveBeenCalledWith("Ligar amanhã.");
  expect(screen.getAllByText("Uma nota tem de 1 a 10 000 caracteres.").length).toBeGreaterThan(0);
  expect(screen.queryByRole("listitem")).toBeNull();
  // Refused: the form stays open with what was typed, the refusal on the field.
  const note = screen.getByRole("textbox", { name: "Nota" }) as HTMLTextAreaElement;
  expect(note.value).toBe(" Ligar amanhã. ");
  expect(note.getAttribute("aria-invalid")).toBe("true");
  answer = null;
  fireEvent.change(note, { target: { value: "Ligar amanhã." } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Guardar" })));
  expect(screen.queryByRole("textbox", { name: "Nota" })).toBeNull();
  expect(screen.getByText("Ligar amanhã.")).toBeTruthy();
  expect(screen.getByText("Adicionado.")).toBeTruthy();
  // Not deletable until the page reads it again with its id.
  expect((screen.getByRole("button", { name: "Eliminar" }) as HTMLButtonElement).disabled).toBe(true);
});

test("deletes a note at once", async () => {
  const onDelete = vi.fn(async () => null);
  await act(async () => render(list({ onDelete, timeZone: undefined })));
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]!));
  expect(onDelete).toHaveBeenCalledWith("n2");
  expect(screen.queryByText("Newer.")).toBeNull();
  expect(screen.getByText("Deleted.")).toBeTruthy();
});

test("hideTitle: a page whose section is already headed Notes draws the card without its own title", async () => {
  await act(async () => render(list({ hideTitle: true })));
  expect(screen.queryByRole("heading", { name: "Notes" })).toBeNull();
  expect(screen.getByText("Newer.")).toBeTruthy();
});

test("a note that failed to reach the server keeps the form open as typed, with nothing marked", async () => {
  const onAdd = vi.fn(async (): Promise<null> => {
    throw new Error("offline");
  });
  await act(async () => render(list({ onAdd, notes: Promise.resolve([]) })));
  fireEvent.click(screen.getByRole("button", { name: "Add Note" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), { target: { value: "Call back." } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  const note = screen.getByRole("textbox", { name: "Note" }) as HTMLTextAreaElement;
  expect(note.value).toBe("Call back.");
  expect(note.getAttribute("aria-invalid")).toBeNull();
});

test("a note with the same words as one listed still reaches the server, and both show once it has it", async () => {
  const onAdd = vi.fn(async () => null);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const { rerender } = await act(async () => render(list({ onAdd })));
  fireEvent.click(screen.getByRole("button", { name: "Add Note" }));
  fireEvent.change(screen.getByRole("textbox", { name: "Note" }), { target: { value: "Older." } });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  expect(onAdd).toHaveBeenCalledWith("Older.");
  expect(screen.getByText("Added.")).toBeTruthy();
  const again: PartyNote = { id: "n3", text: "Older.", createdAt: new Date("2026-12-03T10:00:00Z"), createdBy: "a" };
  await act(async () => rerender(list({ onAdd, notes: Promise.resolve([...NOTES, again]) })));
  expect(screen.getAllByText("Older.")).toHaveLength(2);
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});

test("deleting one of two notes with the same words marks and deletes only that one, as notes are known by their id", async () => {
  let finish: (answer: null) => void = () => {};
  const onDelete = vi.fn(() => new Promise<null>((resolve) => (finish = resolve)));
  const same: PartyNote[] = [
    { id: "s1", text: "Same words.", createdAt: new Date("2026-12-01T10:00:00Z"), createdBy: null },
    { id: "s2", text: "Same words.", createdAt: new Date("2026-12-02T10:00:00Z"), createdBy: null },
  ];
  await act(async () => render(list({ onDelete, notes: Promise.resolve(same) })));
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]!));
  expect(onDelete).toHaveBeenCalledWith("s2");
  // While the server answers, only the one pressed is marked as busy.
  expect(screen.getAllByRole("listitem").map((item) => item.getAttribute("aria-busy"))).toEqual(["true", null]);
  await act(async () => finish(null));
  // Deleted, only that one goes: the other stays, still deletable.
  expect(screen.getAllByText("Same words.")).toHaveLength(1);
  expect((screen.getByRole("button", { name: "Delete" }) as HTMLButtonElement).disabled).toBe(false);
});

test("two notes added with the same words, then one deleted: once the page's list comes back with one, one shows", async () => {
  const onAdd = vi.fn(async () => null);
  const onDelete = vi.fn(async () => null);
  const { rerender } = await act(async () => render(list({ onAdd, onDelete, notes: Promise.resolve([]) })));
  const addNote = async () => {
    fireEvent.click(screen.getByRole("button", { name: "Add Note" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Note" }), { target: { value: "Same words." } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
  };
  const first: PartyNote = {
    id: "s1",
    text: "Same words.",
    createdAt: new Date("2026-12-01T10:00:00Z"),
    createdBy: null,
  };
  const second: PartyNote = {
    id: "s2",
    text: "Same words.",
    createdAt: new Date("2026-12-02T10:00:00Z"),
    createdBy: null,
  };
  await addNote();
  await act(async () => rerender(list({ onAdd, onDelete, notes: Promise.resolve([first]) })));
  await addNote();
  await act(async () => rerender(list({ onAdd, onDelete, notes: Promise.resolve([first, second]) })));
  expect(screen.getAllByText("Same words.")).toHaveLength(2);
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]!));
  expect(onDelete).toHaveBeenCalledWith("s2");
  expect(screen.getAllByText("Same words.")).toHaveLength(1);
  // The page's list read again after Delete: still one, the added note never coming back.
  await act(async () => rerender(list({ onAdd, onDelete, notes: Promise.resolve([first]) })));
  expect(screen.getAllByText("Same words.")).toHaveLength(1);
});
