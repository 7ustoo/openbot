import type { UiBlockResponse, UiBlockSpec } from "@openbot/contracts/ui-blocks";
export interface UiBlockingBlockProps extends Omit<UiBlockProps<UiBlockSpec>, "onRespond"> {
  onRespond: (response: UiBlockResponse, preview?: string) => void;
  canEditPreview?: boolean | undefined;
  onPreviewDraftChange?: ((draft: string | undefined) => void) | undefined;
        {(spec) => (
          <UiConfirmBlock
            {...shared}
            spec={spec()}
            renderPreview={props.renderPreview}
            canEditPreview={props.canEditPreview}
            onDraftChange={props.onPreviewDraftChange}
          />
        )}
      <Match when={(props.spec.type === "choice" || props.spec.type === "quick_replies") && props.spec}>
        {(spec) => <UiFormBlock {...shared} spec={spec()} />}
