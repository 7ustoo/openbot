import { messages as crm } from "./crm";
import { messages as sitePage } from "./sitePage";
import { messages as vault } from "./vault";
import { messages as workflow } from "./workflow";
 * Simplified Chinese. Written from the English source and not yet reviewed by a native speaker:
 * read it as a first draft that is safe to ship behind an explicit language choice, not as final
 * copy. A key that is missing here renders its English source.
 * Notes for a reviewer. The interface uses 你 and plain verbs for actions, as docs/i18n.md says.
 * Product names stay in Latin script: OpenBot is the application name, and ZIP and JSON are the
 * file formats a picker shows.
  ...workflow,
  ...vault,
  ...sitePage,
  ...crm,
