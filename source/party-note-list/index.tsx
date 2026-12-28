"use client";
import { Suspense, use, useMemo, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { SectionAction } from "@sharadox/interface-web-library/section";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { useOptimisticList } from "@sharadox/interface-web-library/optimistic-list";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { PARTY_NOTE_MAXIMUM_LENGTH } from "@sharadox/party-web-library/party";
import { explainPartyRefusal, PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { PartyNoteListProperties } from "@sharadox/party-web-library/party-note-list/type";
import type { PartyNote } from "@sharadox/party-web-library/party/type";
import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";

type Shown = Omit<PartyNoteListProperties, "notes"> & { notes: PartyNote[] | undefined };

/**
 * The key each note shown at once (Add Note, before the page reads it again with its id) is known by, a new one for
 * each, so two notes with the same words stay two.
 */
const unsaved = new WeakMap<PartyNote, string>();
let unsavedCount = 0;

/** How a note is matched in the list: by its id, never by its words (two notes may have the same words). */
const identify = (note: PartyNote) => note.id || unsaved.get(note)!;

/** How many of the notes have these words. */
const countWords = (notes: readonly PartyNote[], text: string) => notes.filter((note) => note.text === text).length;

/** The card, with its notes or (on their way) a skeleton, Add Note first. */
function NoteView({ locale, notes, onAdd, onDelete, timeZone, hideTitle }: Shown) {
  const words = useMemo(
    () => ({
      done: say(PARTY_WORDS.common.done, locale),
      failed: say(PARTY_WORDS.common.failed, locale),
      explain: (refusal: { reason: string }) => explainPartyRefusal(refusal, locale),
    }),
    [locale],
  );
  const run = useScreenAction(words);
  const listed = notes ?? [];
  const list = useOptimisticList(listed, identify);
  // An added note shows until the page's own list has it: until more of its notes have its words than before. Once
  // there, it is gone for good: a later list with fewer of those words (one of them deleted) never brings it back.
  const [listedBefore] = useState(() => new WeakMap<PartyNote, number>());
  const [arrived] = useState(() => new WeakSet<PartyNote>());
  const shown = list.items.filter(({ item }) => {
    if (item.id !== "") return true;
    if (!arrived.has(item) && countWords(listed, item.text) > listedBefore.get(item)!) arrived.add(item);
    return !arrived.has(item);
  });
  const [adding, setAdding] = useState(false);
  // The server answering Save, and its refusal's words on the field, everything typed kept.
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const open = (shown: boolean) => {
    setError(null);
    setAdding(shown);
  };
  const date = new Intl.DateTimeFormat(locale === "pt" ? "pt-PT" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  });
  const add = (
    <Button look="secondary" icon="plus" disabled={notes === undefined || adding} onClick={() => open(true)}>
      {say(PARTY_WORDS.note.add, locale)}
    </Button>
  );
  return (
    <Card
      title={hideTitle ? undefined : say(PARTY_WORDS.field.notes, locale)}
      description={hideTitle ? undefined : say(PARTY_WORDS.note.notesText, locale)}
      {...(hideTitle ? {} : { action: add, actionPlace: "head" as const })}
    >
      {hideTitle && <SectionAction>{add}</SectionAction>}
      {adding && (
        <form
          className={styles.form}
          onSubmit={async (event) => {
            event.preventDefault();
            const text = String(new FormData(event.currentTarget).get("text")).trim();
            const note: PartyNote = { id: "", text, createdAt: new Date(), createdBy: null };
            unsaved.set(note, `unsaved-${(unsavedCount += 1)}`);
            listedBefore.set(note, countWords(listed, text));
            // Shown at once, the form open and waiting: done, it closes; refused, it stays as typed.
            let answer = null as ScreenAnswer;
            setError(null);
            setSaving(true);
            const done = await list.add(note, () =>
              run(async () => (answer = await onAdd(text)), say(PARTY_WORDS.common.added, locale)),
            );
            setSaving(false);
            if (done) setAdding(false);
            else setError(answer && explainPartyRefusal(answer, locale));
          }}
        >
          <TextArea
            label={say(PARTY_WORDS.field.note, locale)}
            name="text"
            maxLength={PARTY_NOTE_MAXIMUM_LENGTH}
            required
            autoFocus
            rows={3}
            disabled={saving}
            error={error}
          />
          <div className={styles.buttons}>
            <Button type="button" look="plain" onClick={() => open(false)}>
              {say(PARTY_WORDS.common.cancel, locale)}
            </Button>
            <Button type="submit" look="primary" pending={saving} pendingLabel={say(PARTY_WORDS.common.saving, locale)}>
              {say(PARTY_WORDS.common.save, locale)}
            </Button>
          </div>
        </form>
      )}
      {notes === undefined ? (
        <SkeletonValue width="30ch" label={say(PARTY_WORDS.common.loading, locale)} />
      ) : shown.length === 0 ? (
        <p className={styles.empty}>{say(PARTY_WORDS.note.noNotes, locale)}</p>
      ) : (
        <ul className={styles.list}>
          {[...shown]
            .sort((first, second) => second.item.createdAt.getTime() - first.item.createdAt.getTime())
            .map(({ item, pending }) => (
              <li
                key={identify(item)}
                className={pending ? `${styles.note} ${styles.pending}` : styles.note}
                aria-busy={pending || undefined}
              >
                <div className={styles.text}>
                  <p>{item.text}</p>
                  <time dateTime={item.createdAt.toISOString()}>{date.format(item.createdAt)}</time>
                </div>
                <div className={styles.delete}>
                  <Button
                    look="plain"
                    icon="trash"
                    disabled={pending || item.id === ""}
                    onClick={() =>
                      list.remove(item.id, () => run(() => onDelete(item.id), say(PARTY_WORDS.common.deleted, locale)))
                    }
                  >
                    {say(PARTY_WORDS.common.delete, locale)}
                  </Button>
                </div>
              </li>
            ))}
        </ul>
      )}
    </Card>
  );
}

/** The card once the notes are there. */
function LoadedNotes({ notes, ...properties }: PartyNoteListProperties) {
  return <NoteView {...properties} notes={use(notes)} />;
}

/**
 * A party's notes on a card, newest first, each with its time and Delete; Add Note first, then the note's field with
 * Save and Cancel. An added note shows at once and a deleted one goes at once (with a loader until the server
 * answers), both taken back if refused, with a notification either way.
 *
 * @example
 * <PartyNoteList locale="en" notes={party.then(({ notes }) => notes)} onAdd={addNote} onDelete={deleteNote} />
 */
export function PartyNoteList(properties: PartyNoteListProperties) {
  return (
    <Suspense fallback={<NoteView {...properties} notes={undefined} />}>
      <LoadedNotes {...properties} />
    </Suspense>
  );
}
