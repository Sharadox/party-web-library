import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { PARTY_WORDS, say } from "@sharadox/party-web-library/party-words";
import styles from "./index.module.scss";
import type { PartyDetailViewProperties } from "@sharadox/party-web-library/party-detail-view/type";
import type { PartyLocale } from "@sharadox/party-web-library/party-words/type";

/** A language's words, or its identifier when the words have none. */
const languageWord = (language: string, locale: PartyLocale) =>
  language in PARTY_WORDS.language ? say(PARTY_WORDS.language[language as "en" | "pt"], locale) : language;

/**
 * A party's details read-only, as a list of terms: Kind, Roles, Tax Number, Emails (the main one first), Telephones,
 * Addresses (the billing one marked) and Language; "None" where there is nothing.
 *
 * @example
 * <PartyDetailView locale="en" values={party} />
 */
export function PartyDetailView({ locale, values }: PartyDetailViewProperties) {
  const none = say(PARTY_WORDS.common.none, locale);
  const each = (texts: string[]) => (texts.length > 0 ? texts.map((text) => <span key={text}>{text}</span>) : none);
  return (
    <dl className={styles.details}>
      <dt>{say(PARTY_WORDS.field.kind, locale)}</dt>
      <dd>{say(PARTY_WORDS.kind[values.kind], locale)}</dd>
      <dt>{say(PARTY_WORDS.field.roles, locale)}</dt>
      <dd>{each(values.roles.map((role) => say(PARTY_WORDS.role[role], locale)))}</dd>
      <dt>{say(PARTY_WORDS.field.taxNumber, locale)}</dt>
      <dd>{values.taxNumber ? `${values.taxNumber.countryCode} ${values.taxNumber.value}` : none}</dd>
      <dt>{say(PARTY_WORDS.field.emails, locale)}</dt>
      <dd>{each(values.emails)}</dd>
      <dt>{say(PARTY_WORDS.field.telephones, locale)}</dt>
      <dd>{each(values.telephones)}</dd>
      <dt>{say(PARTY_WORDS.field.addresses, locale)}</dt>
      <dd>
        {values.addresses.length > 0
          ? values.addresses.map((address, index) => (
              <span key={index}>
                {[address.line1, address.line2, `${address.postalCode} ${address.locality}`, address.countryCode]
                  .filter(Boolean)
                  .join(", ")}{" "}
                {address.billing && <StatusBadge tone="accent">{say(PARTY_WORDS.field.billing, locale)}</StatusBadge>}
              </span>
            ))
          : none}
      </dd>
      <dt>{say(PARTY_WORDS.field.language, locale)}</dt>
      <dd>{values.language ? languageWord(values.language, locale) : none}</dd>
    </dl>
  );
}
