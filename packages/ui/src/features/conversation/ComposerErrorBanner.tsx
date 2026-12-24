import type { JSX } from "@solidjs/web";
import { createEffect, createMemo } from "solid-js";
import { ComposerNotice } from "./ComposerNotice";

export function ComposerErrorBanner(props: {
  message: string;
  title?: string | undefined;
  tone?: "warning" | "danger";
  reference?: string | null | undefined;
  onShown?: (message: string) => void;
  conversationKey?: string | null;
  onDismiss: () => void;
  action?: JSX.Element;
}): JSX.Element {
  const shown = createMemo(() => JSON.stringify([props.conversationKey ?? null, props.message]));
  createEffect(shown, () => {
    props.onShown?.(props.message);
  });
  return (
    <ComposerNotice
      tone={props.tone ?? "danger"}
      title={props.title}
      body={props.message}
      reference={props.reference}
      conversationKey={props.conversationKey}
      action={props.action}
      onDismiss={() => props.onDismiss()}
    />
  );
}
