"use client";
import { Checkbox } from "@sharadox/interface-web-library/checkbox";
import { Select } from "@sharadox/interface-web-library/select";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { PARTY_NAME_MAXIMUM_LENGTH, PARTY_ROLES } from "@sharadox/party-web-library/party";
import { PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { PartyFieldsProperties } from "@sharadox/party-web-library/party-fields/type";

/**
 * A party's fields, named for `readPartyForm` and `readPartyUpdate`: Name, Kind, Roles, Emails and Telephones (one per
 * line, the first email the main one), Tax Number and its country, one Address (an edited party's first) with its
 * billing mark, and Language. Filled from `party` when editing one.
 *
 * @example
 * <form onSubmit={…}><PartyFields locale="en" defaultRoles={["client"]} defaultCountryCode="PT" /></form>
 */
export function PartyFields({
  locale,
  party,
  defaultRoles = [],
  defaultCountryCode = "PT",
  languages = ["pt", "en"],
}: PartyFieldsProperties) {
  const words = PARTY_WORDS.field;
  const address = party?.addresses[0];
  const roles = party?.roles ?? defaultRoles;
  return (
    <div className={styles.fields}>
      <TextField
        className={styles.wide}
        label={say(words.name, locale)}
        name="name"
        defaultValue={party?.name}
        maxLength={PARTY_NAME_MAXIMUM_LENGTH}
        autoComplete="off"
        required
      />
      <Select
        label={say(words.kind, locale)}
        name="kind"
        defaultValue={party?.kind ?? "person"}
        options={[
          { value: "person", label: say(PARTY_WORDS.kind.person, locale) },
          { value: "company", label: say(PARTY_WORDS.kind.company, locale) },
        ]}
      />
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
        hint={say(words.emailsHint, locale)}
        defaultValue={party?.emails.join("\n")}
        rows={2}
      />
      <TextArea
        label={say(words.telephones, locale)}
        name="telephones"
        hint={say(words.telephonesHint, locale)}
        defaultValue={party?.telephones.join("\n")}
        rows={2}
      />
      <TextField
        label={say(words.taxNumber, locale)}
        name="tax-number"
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
