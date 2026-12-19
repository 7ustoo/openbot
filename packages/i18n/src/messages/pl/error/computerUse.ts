import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/computerUse";

export const messages = {
  "error.computerUse.noAppToDrag": "Ta kompilacja OpenBot nie ma aplikacji do przeciągnięcia.",
  "error.computerUse.helpWindowChanged": "Okno pomocy uprawnień zmieniło się przed rozpoczęciem przeciągania.",
  "error.computerUse.noAppToShow": "Ta kompilacja OpenBot nie ma aplikacji do pokazania.",
  "error.computerUse.fastModel": "Użyj konta Codex z modelem GPT Terra lub konta Claude z modelem Haiku.",
  "error.computerUse.assistantFailed": "Asystent nie mógł wykonać tego kroku. Spróbuj ponownie.",
  "error.computerUse.findTarget":
    "Zezwól na dostęp do ekranu, aby znaleźć ten element. Możesz też przesunąć na niego wskaźnik i powiedzieć „Mark here”.",
  "error.computerUse.markPosition": "Wybierz punkt na tym ekranie, poza panelem.",
  "error.computerUse.permissionRequest":
    "Sprawdź prośbę systemu o uprawnienia. OpenBot zatrzymał zadanie i wyczyścił kolejkę.",
  "error.computerUse.queueFull": "Kolejka jest pełna. Poczekaj na zakończenie jednego z poleceń.",
  "error.computerUse.enable":
    "Włącz Sterowanie komputerem w OpenBot i zezwól na dostęp do ekranu, aby sterować aplikacjami.",
  "error.computerUse.changed": "Okno docelowe się zmieniło. Powiedz mi, co zrobić dalej.",
  "error.computerUse.backgroundDrag": "Przeciąganie w tym oknie wymaga przesunięcia kursora. Zatrzymuję działanie.",
  "error.computerUse.canvasChanged":
    "Nie udało mi się sprawdzić rysunku. Zostaw widoczny obszar rysowania i powiedz mi, co zrobić dalej.",
  "error.computerUse.limit": "Zadanie zostało wstrzymane. Poproś mnie o kontynuację.",
  "error.computerUse.noDriver": "Ten komputer nie ma sterownika Sterowania komputerem.",
  "error.computerUse.socketPathTooLong":
    "Ścieżka gniazda Sterowania komputerem ma {length} znaków, a ten system dopuszcza {limit}.",
  "error.computerUse.socketDirectoryNotDirectory": "Katalog gniazda Sterowania komputerem {path} nie jest katalogiem.",
  "error.computerUse.socketDirectoryOtherOwner":
    "Katalog gniazda Sterowania komputerem {path} należy do innego użytkownika.",
  "error.computerUse.socketDirectoryShared":
    "Katalog gniazda Sterowania komputerem {path} jest dostępny dla innych użytkowników.",
  "error.computerUse.socketNotReady": "Nie przyjął połączenia w ciągu {seconds} s. {reason}",
  "error.computerUse.stoppedByUser":
    "Użytkownik zatrzymał Sterowanie komputerem dla tego agenta. Nie używaj Sterowania komputerem ponownie w tej turze.",
} as const satisfies PartialTranslation<typeof source>;
