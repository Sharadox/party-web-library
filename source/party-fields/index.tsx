"use client";
import { Checkbox } from "@sharadox/interface-web-library/checkbox";
import { Select } from "@sharadox/interface-web-library/select";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { PARTY_NAME_MAXIMUM_LENGTH, PARTY_ROLES } from "@sharadox/party-web-library/party";
import { explainPartyRefusal, PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { PartyField, PartyFieldsProperties } from "@sharadox/party-web-library/party-fields/type";
import type { PartyKind } from "@sharadox/party-web-library/party/type";

/** The field each refusal is about: the server's answer shows on it. */
const REFUSAL_FIELD: Record<string, PartyField> = {
  "name-invalid": "name",
  "email-invalid": "emails",
  "telephone-invalid": "telephones",
  "tax-number-invalid": "tax-number",
  "tax-number-taken": "tax-number",
  "address-invalid": "line-1",
};

/**
 * The field of `PartyFields` a party's refusal is about (`tax-number-taken` → `tax-number`), or null when it is about
 * none.
 *
 * @example
 * partyRefusalField("email-invalid"); // "emails"
 */
export function partyRefusalField(reason: string): PartyField | null {
  return REFUSAL_FIELD[reason] ?? null;
}

/**
 * A party's fields, named for `readPartyForm` and `readPartyUpdate`: Name, Kind, Roles, Emails and Telephones (one per
 * line, the first email the main one), Tax Number and its country, one Address (an edited party's first) with its
 * billing mark, and Language. Filled from `party` when editing one. A new party's Kind starts as `defaultKind`
 * (Person by default), or as none to choose (`null`), with `kindError` under it when it is missing. A `refusal` (the
 * server's answer to the last save) shows on the field it is about.
 *
 * @example
 * <form onSubmit={…}><PartyFields locale="en" defaultRoles={["client"]} defaultCountryCode="PT" /></form>
 */
export function PartyFields({
  locale,
  party,
  defaultRoles = [],
  defaultKind = "person",
  kindError,
  refusal = null,
  onKindChange,
  defaultCountryCode = "PT",
  languages = ["pt", "en"],
}: PartyFieldsProperties) {
  const words = PARTY_WORDS.field;
  const address = party?.addresses[0];
  const roles = party?.roles ?? defaultRoles;
  /** The refusal's words on the field it is about. */
  const errorOn = (field: PartyField) =>
    refusal && partyRefusalField(refusal.reason) === field ? { error: explainPartyRefusal(refusal, locale) } : {};
  return (
    <div className={styles.fields}>
      <TextField
        className={styles.wide}
        label={say(words.name, locale)}
        name="name"
        {...errorOn("name")}
        defaultValue={party?.name}
        maxLength={PARTY_NAME_MAXIMUM_LENGTH}
        autoComplete="off"
        required
      />
      <div className={styles.field}>
        <Select
          label={say(words.kind, locale)}
          name="kind"
          defaultValue={party?.kind ?? defaultKind ?? ""}
          placeholder={say(words.kindChoose, locale)}
          onChange={(kind) => onKindChange?.(kind as PartyKind)}
          options={[
            { value: "person", label: say(PARTY_WORDS.kind.person, locale) },
            { value: "company", label: say(PARTY_WORDS.kind.company, locale) },
          ]}
        />
        {kindError && (
          <span className={styles.error} role="alert">
            {kindError}
          </span>
        )}
      </div>
      <Select
        label={say(words.language, locale)}
        name="language"
        defaultValue={party?.language ?? languages[0]}
        options={languages.map((language) => ({ value: language, label: say(PARTY_WORDS.language[language], locale) }))}
      />
      <fieldset className={`${styles.group} ${styles.wide}`}>
        <legend>{say(words.roles, locale)}</legend>
        {PARTY_ROLES.map((role) => (
          <Checkbox
            key={role}
            name="role"
            value={role}
            label={say(PARTY_WORDS.role[role], locale)}
            defaultChecked={roles.includes(role)}
          />
        ))}
      </fieldset>
      <TextArea
        label={say(words.emails, locale)}
        name="emails"
        {...errorOn("emails")}
        hint={say(words.emailsHint, locale)}
        defaultValue={party?.emails.join("\n")}
        rows={2}
      />
      <TextArea
        label={say(words.telephones, locale)}
        name="telephones"
        {...errorOn("telephones")}
        hint={say(words.telephonesHint, locale)}
        defaultValue={party?.telephones.join("\n")}
        rows={2}
      />
      <TextField
        label={say(words.taxNumber, locale)}
        name="tax-number"
        {...errorOn("tax-number")}
        defaultValue={party?.taxNumber?.value}
        autoComplete="off"
      />
      <TextField
        label={say(words.taxCountry, locale)}
        name="tax-country"
        defaultValue={party?.taxNumber?.countryCode ?? defaultCountryCode}
        maxLength={2}
      />
      <fieldset className={`${styles.fields} ${styles.group} ${styles.wide}`}>
        <legend>{say(words.address, locale)}</legend>
        <TextField
          className={styles.wide}
          label={say(words.line1, locale)}
          name="line-1"
          {...errorOn("line-1")}
          defaultValue={address?.line1}
          autoComplete="off"
        />
        <TextField
          className={styles.wide}
          label={say(words.line2, locale)}
          name="line-2"
          defaultValue={address?.line2}
          autoComplete="off"
        />
        <TextField
          label={say(words.postalCode, locale)}
          name="postal-code"
          defaultValue={address?.postalCode}
          autoComplete="off"
        />
        <TextField
          label={say(words.locality, locale)}
          name="locality"
          defaultValue={address?.locality}
          autoComplete="off"
        />
        <TextField
          label={say(words.country, locale)}
          name="country"
          defaultValue={address?.countryCode ?? defaultCountryCode}
          maxLength={2}
        />
        <Checkbox name="billing" label={say(words.billing, locale)} defaultChecked={address?.billing ?? false} />
      </fieldset>
    </div>
  );
}
