import { messages as errorCrm } from "./error/crm";
import { messages as errorEmail } from "./error/email";
import { messages as errorVault } from "./error/vault";
import { messages as errorWorkflow } from "./error/workflow";
import { messages as statusSite } from "./status/site";
  ...errorWorkflow,
  ...errorCrm,
  ...errorEmail,
  ...errorVault,
  ...statusSite,
