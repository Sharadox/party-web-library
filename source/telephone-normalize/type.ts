/** How to read telephone numbers typed without their country. */
export interface TelephoneOptions {
  /** The country calling code a number without one belongs to (`351` for Portugal); none: every number needs one. */
  callingCode?: string;
}
