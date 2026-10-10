import { messages as errorMessaging } from "./error/messaging";
import { messages as errorReference } from "./error/reference";
import { messages as statusMessaging } from "./status/messaging";
  ...errorReference,
  ...errorMessaging,
  ...statusMessaging,
