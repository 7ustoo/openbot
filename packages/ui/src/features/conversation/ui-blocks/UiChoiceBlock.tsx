import { Button, Input, Kbd } from "@openbot/ui";
      subtitle={multiple() && !frozen() ? t("prompt.question.chooseAll") : undefined}
      actions={
        <Button type="button" size="sm" disabled={locked() || picked().length === 0} onClick={submit}>
          {props.spec.submit ?? t("uiBlock.choice.submit")}
        </Button>
      }
        <p id={hintId} class="sr-only">
