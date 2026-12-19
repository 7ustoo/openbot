import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/computerUse";

export const messages = {
  "error.computerUse.noAppToDrag": "Deze build van OpenBot heeft geen app om te slepen.",
  "error.computerUse.helpWindowChanged": "Het hulpvenster voor toestemmingen is gewijzigd voordat het slepen begon.",
  "error.computerUse.noAppToShow": "Deze build van OpenBot heeft geen app om te tonen.",
  "error.computerUse.fastModel": "Gebruik een Codex-account met GPT Terra of een Claude-account met Haiku.",
  "error.computerUse.assistantFailed": "De assistent kon deze stap niet voltooien. Probeer het opnieuw.",
  "error.computerUse.findTarget":
    "Geef toegang tot het scherm om dit onderdeel te vinden. Je kunt ook de aanwijzer erop zetten en ‘Mark here’ zeggen.",
  "error.computerUse.markPosition": "Kies een punt op dit scherm buiten het paneel.",
  "error.computerUse.permissionRequest":
    "Controleer het toestemmingsverzoek van het systeem. OpenBot is gestopt en heeft de wachtrij gewist.",
  "error.computerUse.queueFull": "De wachtrij is vol. Wacht tot een verzoek is voltooid.",
  "error.computerUse.enable":
    "Schakel computerbediening in OpenBot in en geef toegang tot het scherm om apps te bedienen.",
  "error.computerUse.changed": "Het doelvenster is veranderd. Zeg wat ik nu moet doen.",
  "error.computerUse.backgroundDrag":
    "Ik kan in dit venster alleen slepen als ik je aanwijzer verplaats. Ik ben gestopt.",
  "error.computerUse.canvasChanged":
    "Ik kon de tekening niet controleren. Houd het tekengebied in beeld en zeg wat ik nu moet doen.",
  "error.computerUse.limit": "Ik heb de taak gepauzeerd. Vraag me om door te gaan.",
  "error.computerUse.noDriver": "Deze computer heeft geen driver voor Computerbesturing.",
  "error.computerUse.socketPathTooLong":
    "Het socketpad van Computerbesturing is {length} tekens lang, en dit systeem staat {limit} toe.",
  "error.computerUse.socketDirectoryNotDirectory": "De socketmap {path} van Computerbesturing is geen map.",
  "error.computerUse.socketDirectoryOtherOwner":
    "De socketmap {path} van Computerbesturing is van een andere gebruiker.",
  "error.computerUse.socketDirectoryShared":
    "De socketmap {path} van Computerbesturing is toegankelijk voor andere gebruikers.",
  "error.computerUse.socketNotReady": "Er is binnen {seconds} seconden geen verbinding geaccepteerd. {reason}",
  "error.computerUse.stoppedByUser":
    "De gebruiker heeft computerbesturing voor deze agent gestopt. Gebruik computerbesturing niet meer in deze beurt.",
} as const satisfies PartialTranslation<typeof source>;
