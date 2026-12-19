import type { PartialTranslation } from "../../../message";
import type { messages as source } from "../../en/error/computerUse";

export const messages = {
  "error.computerUse.noAppToDrag": "この OpenBot ビルドにはドラッグするアプリケーションがありません。",
  "error.computerUse.helpWindowChanged": "ドラッグを開始する前に、権限のヘルプウィンドウが変わりました。",
  "error.computerUse.noAppToShow": "この OpenBot ビルドには表示するアプリケーションがありません。",
  "error.computerUse.fastModel":
    "GPT Terra が使える Codex アカウントか、Haiku が使える Claude アカウントを使用してください。",
  "error.computerUse.assistantFailed": "アシスタントはこの手順を完了できませんでした。もう一度お試しください。",
  "error.computerUse.findTarget":
    "この項目を見つけるには、画面へのアクセスを許可してください。項目にポインタを合わせて「Mark here」と言うこともできます。",
  "error.computerUse.markPosition": "この画面でパネルの外側にある点を選んでください。",
  "error.computerUse.permissionRequest":
    "システムの許可要求を確認してください。OpenBot は処理を停止し、キューを空にしました。",
  "error.computerUse.queueFull": "キューがいっぱいです。リクエストが完了するまでお待ちください。",
  "error.computerUse.enable":
    "アプリを操作するには、OpenBot でコンピューター操作を有効にし、画面へのアクセスを許可してください。",
  "error.computerUse.changed": "対象のウィンドウが変わりました。次の操作を指示してください。",
  "error.computerUse.backgroundDrag":
    "このウィンドウでドラッグするにはポインターを動かす必要があるため、操作を停止しました。",
  "error.computerUse.canvasChanged":
    "描画を確認できませんでした。キャンバスを表示したまま、次の操作を指示してください。",
  "error.computerUse.limit": "タスクを一時停止しました。続行するには指示してください。",
  "error.computerUse.noDriver": "このコンピューターには Computer Use ドライバーがありません。",
  "error.computerUse.socketPathTooLong":
    "Computer Use のソケットパスは {length} 文字ですが、このシステムでは {limit} 文字までです。",
  "error.computerUse.socketDirectoryNotDirectory":
    "Computer Use のソケットディレクトリ {path} はディレクトリではありません。",
  "error.computerUse.socketDirectoryOtherOwner":
    "Computer Use のソケットディレクトリ {path} は別のユーザーが所有しています。",
  "error.computerUse.socketDirectoryShared":
    "Computer Use のソケットディレクトリ {path} は他のユーザーに公開されています。",
  "error.computerUse.socketNotReady": "{seconds} 秒以内に接続を受け付けませんでした。{reason}",
  "error.computerUse.stoppedByUser":
    "ユーザーがこのエージェントの Computer Use を停止しました。このターンでは Computer Use を再び使わないでください。",
} as const satisfies PartialTranslation<typeof source>;
