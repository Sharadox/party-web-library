import type { PageInput } from "@sharadox/interface-web-library/page/type";
import type { PartyRole } from "@sharadox/party-web-library/party/type";

/** Which parties to list, and which page. */
export interface PartyListInput extends PageInput {
  /** Only the parties with this role (clients, suppliers or referrers); all when left out. */
  role?: PartyRole;
  /** Only the parties whose Name, an email or the tax number holds every one of these words (case aside). */
  search?: string;
}
