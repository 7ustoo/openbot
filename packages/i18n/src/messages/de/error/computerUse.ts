import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/computerUse";

export const messages = {
  "error.computerUse.noAppToDrag": "Diese Version von OpenBot hat keine Anwendung zum Ziehen.",
  "error.computerUse.helpWindowChanged": "Das Hilfefenster für Berechtigungen wurde geändert, bevor das Ziehen begann.",
  "error.computerUse.noAppToShow": "Diese Version von OpenBot hat keine Anwendung zum Anzeigen.",
  "error.computerUse.fastModel": "Verwende ein Codex-Konto mit GPT Terra oder ein Claude-Konto mit Haiku.",
  "error.computerUse.assistantFailed": "Der Assistent konnte diesen Schritt nicht abschließen. Versuche es erneut.",
  "error.computerUse.findTarget":
    "Erlaube den Bildschirmzugriff, um dieses Element zu finden. Du kannst auch den Mauszeiger dorthin bewegen und „Mark here“ sagen.",
  "error.computerUse.markPosition": "Wähle auf diesem Bildschirm einen Punkt außerhalb des Bedienfelds.",
  "error.computerUse.permissionRequest":
    "Prüfe die Berechtigungsanfrage des Systems. OpenBot hat angehalten und die Warteschlange geleert.",
  "error.computerUse.queueFull": "Die Warteschlange ist voll. Warte, bis eine Anfrage abgeschlossen ist.",
  "error.computerUse.enable":
    "Aktiviere die Computersteuerung in OpenBot und erlaube den Bildschirmzugriff, um Apps zu steuern.",
  "error.computerUse.changed": "Das Zielfenster hat sich geändert. Sag mir, was ich als Nächstes tun soll.",
  "error.computerUse.backgroundDrag":
    "Ich kann in diesem Fenster nur mit deinem Mauszeiger ziehen. Ich habe angehalten.",
  "error.computerUse.canvasChanged":
    "Ich konnte die Zeichnung nicht prüfen. Lass die Zeichenfläche sichtbar und sag mir, was ich als Nächstes tun soll.",
  "error.computerUse.limit": "Ich habe die Aufgabe angehalten. Bitte mich, fortzufahren.",
  "error.computerUse.noDriver": "Dieser Computer hat keinen Treiber für die Computersteuerung.",
  "error.computerUse.socketPathTooLong":
    "Der Socket-Pfad der Computersteuerung hat {length} Zeichen. Dieses System erlaubt {limit}.",
  "error.computerUse.socketDirectoryNotDirectory":
    "Das Socket-Verzeichnis der Computersteuerung {path} ist kein Verzeichnis.",
  "error.computerUse.socketDirectoryOtherOwner":
    "Das Socket-Verzeichnis der Computersteuerung {path} gehört einem anderen Benutzer.",
  "error.computerUse.socketDirectoryShared":
    "Das Socket-Verzeichnis der Computersteuerung {path} ist für andere Benutzer zugänglich.",
  "error.computerUse.socketNotReady": "Innerhalb von {seconds} Sekunden wurde keine Verbindung angenommen. {reason}",
  "error.computerUse.stoppedByUser":
    "Der Nutzer hat die Computersteuerung für diesen Agenten gestoppt. Verwende die Computersteuerung in diesem Durchgang nicht mehr.",
} as const satisfies PartialTranslation<typeof source>;
