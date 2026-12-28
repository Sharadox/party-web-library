import type { PartyRefusalReason } from "@sharadox/party-web-library/party-refusal/type";
import type { PartyLocale, PartyText } from "@sharadox/party-web-library/party-words/type";

/**
 * Every word of the party screens, in English and European Portuguese: Title Case for labels, buttons and headings
 * (Portuguese with its small words in lowercase), sentences for the rest. Nothing here names a company.
 */
export const PARTY_WORDS = {
  common: {
    add: { en: "Add", pt: "Adicionar" },
    edit: { en: "Edit", pt: "Editar" },
    save: { en: "Save", pt: "Guardar" },
    saving: { en: "Saving…", pt: "A guardar…" },
    saved: { en: "Saved.", pt: "Guardado." },
    cancel: { en: "Cancel", pt: "Cancelar" },
    delete: { en: "Delete", pt: "Eliminar" },
    deleted: { en: "Deleted.", pt: "Eliminado." },
    added: { en: "Added.", pt: "Adicionado." },
    done: { en: "Done.", pt: "Feito." },
    failed: { en: "That didn't work. Please try again.", pt: "Não resultou. Tente novamente." },
    loading: { en: "Loading…", pt: "A carregar…" },
    none: { en: "None", pt: "Nenhum" },
    actions: { en: "Actions", pt: "Ações" },
    sortBy: { en: "Sort By", pt: "Ordenar por" },
    ascending: { en: "Ascending", pt: "Ascendente" },
    descending: { en: "Descending", pt: "Descendente" },
  },
  party: {
    parties: { en: "Parties", pt: "Entidades" },
    loadingParties: { en: "Loading Parties…", pt: "A carregar Entidades…" },
    add: { en: "Add Party", pt: "Adicionar Entidade" },
    addText: {
      en: "A person or a company you work with. Fill in what you know now; you can change it later.",
      pt: "Uma pessoa ou uma empresa com quem trabalha. Preencha o que sabe agora; pode alterar mais tarde.",
    },
    create: { en: "Create", pt: "Criar" },
    created: { en: "Created.", pt: "Criado." },
    details: { en: "Details", pt: "Detalhes" },
    noParties: { en: "No Parties Yet", pt: "Ainda sem Entidades" },
    noPartiesText: {
      en: "The people and companies you work with show here once added.",
      pt: "As pessoas e empresas com quem trabalha aparecem aqui depois de adicionadas.",
    },
  },
  field: {
    name: { en: "Name", pt: "Nome" },
    kind: { en: "Kind", pt: "Tipo" },
    kindChoose: { en: "Choose a Kind", pt: "Escolha um Tipo" },
    kindMissing: {
      en: "Choose whether it is a person or a company.",
      pt: "Escolha se é uma pessoa ou uma empresa.",
    },
    roles: { en: "Roles", pt: "Funções" },
    email: { en: "Email", pt: "Email" },
    emails: { en: "Emails", pt: "Emails" },
    emailsHint: { en: "One per line; the first is the main one.", pt: "Um por linha; o primeiro é o principal." },
    telephone: { en: "Telephone", pt: "Telefone" },
    telephones: { en: "Telephones", pt: "Telefones" },
    telephonesHint: { en: "One per line.", pt: "Um por linha." },
    taxNumber: { en: "Tax Number", pt: "NIF" },
    taxCountry: { en: "Tax Country", pt: "País do NIF" },
    address: { en: "Address", pt: "Morada" },
    addresses: { en: "Addresses", pt: "Moradas" },
    line1: { en: "Address Line 1", pt: "Morada, Linha 1" },
    line2: { en: "Address Line 2", pt: "Morada, Linha 2" },
    postalCode: { en: "Postal Code", pt: "Código Postal" },
    locality: { en: "Locality", pt: "Localidade" },
    country: { en: "Country", pt: "País" },
    billing: { en: "Billing Address", pt: "Morada de Faturação" },
    language: { en: "Language", pt: "Idioma" },
    account: { en: "Account", pt: "Conta" },
    notes: { en: "Notes", pt: "Notas" },
    note: { en: "Note", pt: "Nota" },
  },
  kind: {
    person: { en: "Person", pt: "Pessoa" },
    company: { en: "Company", pt: "Empresa" },
  },
  role: {
    client: { en: "Client", pt: "Cliente" },
    supplier: { en: "Supplier", pt: "Fornecedor" },
    referrer: { en: "Referrer", pt: "Referenciador" },
  },
  language: {
    en: { en: "English", pt: "Inglês" },
    pt: { en: "Portuguese", pt: "Português" },
  },
  account: {
    linked: { en: "Linked", pt: "Associada" },
    unlinked: { en: "Not Linked", pt: "Não Associada" },
    linkedText: {
      en: "They see their quotations, jobs and payments when signed in.",
      pt: "Vê os seus orçamentos, trabalhos e pagamentos quando inicia sessão.",
    },
    unlinkedText: {
      en: "It links by itself once they sign in with one of these emails.",
      pt: "Associa-se sozinha quando iniciar sessão com um destes emails.",
    },
    unlink: { en: "Unlink", pt: "Desassociar" },
    unlinkDone: { en: "Unlinked.", pt: "Desassociada." },
  },
  note: {
    add: { en: "Add Note", pt: "Adicionar Nota" },
    notesText: {
      en: "Short notes your team keeps about this person or company, such as how they like to be contacted.",
      pt: "Notas curtas que a sua equipa guarda sobre esta pessoa ou empresa, como a forma como preferem ser contactados.",
    },
    noNotes: { en: "No notes yet.", pt: "Ainda sem notas." },
  },
  refusal: {
    "party-missing": { en: "This party is no longer here.", pt: "Esta entidade já não existe." },
    "note-missing": { en: "This note is no longer here.", pt: "Esta nota já não existe." },
    "name-invalid": { en: "A name has 1 to 200 characters.", pt: "Um nome tem de 1 a 200 caracteres." },
    "email-invalid": { en: "One of the emails isn't an email.", pt: "Um dos emails não é um email." },
    "telephone-invalid": {
      en: "One of the telephones isn't a number with its country code.",
      pt: "Um dos telefones não é um número com o indicativo do país.",
    },
    "tax-number-invalid": { en: "That tax number isn't valid.", pt: "Esse NIF não é válido." },
    "address-invalid": { en: "An address is missing a part.", pt: "Falta uma parte numa morada." },
    "language-invalid": { en: "That isn't a language.", pt: "Isso não é um idioma." },
    "note-invalid": { en: "A note has 1 to 10,000 characters.", pt: "Uma nota tem de 1 a 10 000 caracteres." },
    "billing-address-invalid": {
      en: "Only one address can be the billing address.",
      pt: "Só uma morada pode ser a de faturação.",
    },
    "contact-person-invalid": {
      en: "Contact persons are people, and only companies have them.",
      pt: "Os contactos são pessoas, e só as empresas os têm.",
    },
    "tax-number-taken": { en: "Another party has that tax number.", pt: "Outra entidade tem esse NIF." },
    "party-in-use": {
      en: "Something still needs this party (a job, an order or a payment).",
      pt: "Algo ainda precisa desta entidade (um trabalho, uma encomenda ou um pagamento).",
    },
    "party-linked": {
      en: "This party is linked to another Account.",
      pt: "Esta entidade está associada a outra Conta.",
    },
    "account-taken": {
      en: "That Account is linked to another party.",
      pt: "Essa Conta está associada a outra entidade.",
    },
    "merge-same": { en: "A party can't merge with itself.", pt: "Uma entidade não se pode juntar a si própria." },
    "merge-conflict": {
      en: "These two parties can't become one.",
      pt: "Estas duas entidades não se podem juntar.",
    },
  } satisfies Record<PartyRefusalReason, PartyText>,
} as const;

/**
 * A text in the reader's language.
 *
 * @example
 * say(PARTY_WORDS.field.name, "pt"); // "Nome"
 */
export function say(text: PartyText, locale: PartyLocale): string {
  return text[locale];
}

/**
 * The words of a refusal's reason (a party function's, or the application's own, which falls back to a generic
 * sentence).
 *
 * @example
 * explainPartyRefusal({ reason: "tax-number-taken" }, "en"); // "Another party has that tax number."
 */
export function explainPartyRefusal({ reason }: { reason: string }, locale: PartyLocale): string {
  const known = (PARTY_WORDS.refusal as Record<string, PartyText>)[reason];
  return known ? known[locale] : PARTY_WORDS.common.failed[locale];
}
