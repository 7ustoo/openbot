import type { UiBlockResponse, UiBlockSpec } from "@openbot/contracts/ui-blocks";
export interface UiBlockingBlockProps extends Omit<UiBlockProps<UiBlockSpec>, "onRespond"> {
  /** Gets the response, and a confirm block's edited preview when the person changed it. */
  onRespond: (response: UiBlockResponse, preview?: string) => void;
  /** Lets a confirm block's preview be edited in the card (see `UiConfirmBlock`). */
  canEditPreview?: boolean | undefined;
/** The card for any blocking block type: confirm, choice or form. An old quick replies block shows as a choice. */
        {(spec) => (
          <UiConfirmBlock
            {...shared}
            spec={spec()}
            renderPreview={props.renderPreview}
            canEditPreview={props.canEditPreview}
          />
        )}
      <Match when={(props.spec.type === "choice" || props.spec.type === "quick_replies") && props.spec}>
        {(spec) => <UiFormBlock {...shared} spec={spec()} />}
