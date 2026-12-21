/** A column, somewhere in the database, whose foreign key points at a table's id. */
export interface Reference {
  schema: string;
  table: string;
  column: string;
}
