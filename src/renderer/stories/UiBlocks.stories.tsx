import { UI_API_KEY_SCOPE_FIELD_ID, uiBlockOutcomeText } from "@openbot/contracts/ui-blocks";
/** The plan card of `acknowledge_request`. The host presses Start when nobody answers in 10 s. */
const planSpec: UiConfirmSpec = {
  type: "confirm",
  title: "On it. This is my plan for the 502 on staging.",
  fields: [
    { label: "First", value: "Read the nginx and API logs on staging" },
    { label: "Then", value: "Fix the cause, for example restart the API container" },
  ],
  actions: [
    { id: "start", label: "Start", style: "primary" },
    { id: "alternative", label: "Only find the cause" },
    { id: "cancel", label: "Cancel", style: "ghost" },
  ],
};

// Agents no longer get quick replies; a stored or remote one shows as a choice.
  onSkip?: () => void;
  footerFieldId?: string | undefined;
        footerFieldId={props.footerFieldId}
        onSkip={() => setState({ status: "closed" })}
const LiveQuick = live<UiQuickRepliesSpec>(UiChoiceBlock);
/** A draft taller than the preview box fades out at its end, and "Show all" under it opens the rest. */
export const ConfirmLongPreview: Story = {
  render: (args) => (
    <LiveConfirm
      spec={{
        ...confirmSpec,
        preview: Array.from({ length: 6 }, () => confirmSpec.preview).join("\n\n"),
      }}
      onRespond={args.onRespond}
    />
  ),
};

/** Skip and three long buttons do not fit on one row of a chat-wide card: the buttons fill both rows. */
export const ConfirmManyActions: Story = {
  render: (args) => (
    <div style={{ "max-width": "540px" }}>
      <LiveConfirm
        spec={{
          type: "confirm",
          title: "Publish the release post?",
          preview: "OpenBot 0.65 is out. Agents now ask questions in one prompt.",
          actions: [
            { id: "publish", label: "Publish on all channels", style: "primary" },
            { id: "schedule", label: "Schedule for tomorrow" },
            { id: "draft", label: "Save as a draft" },
          ],
        }}
        onRespond={args.onRespond}
      />
    </div>
  ),
};

/** Start counts down to the time the host answers. Cancel sits at the far end, and there is no Skip. */
export const PlanCountdown: Story = {
  render: (args) => (
    <LiveConfirm
      spec={planSpec}
      state={{ status: "pending", autoAnswer: { actionId: "start", at: new Date(Date.now() + 10_000).toISOString() } }}
      onRespond={args.onRespond}
    />
  ),
};

/** Nobody answered in time, so the host pressed Start. */
export const PlanAutoAnswered: Story = {
  render: (args) => (
    <LiveConfirm
      spec={planSpec}
      state={{
        ...answered(planSpec, { actionId: "start" }),
        autoAnswer: { actionId: "start", at: new Date().toISOString(), done: true },
      }}
      onRespond={args.onRespond}
    />
  ),
};

const vaultLoginSpec: UiFormSpec = {
  type: "form",
  title: "Test account for the Hetzner console (ask Sam for the password)",
  fields: [
    { id: "website", kind: "text", label: "Website", required: true, value: "console.hetzner.com" },
    { id: "username", kind: "text", label: "Username or email", value: "ada@example.com" },
    { id: "password", kind: "text", label: "Password", required: true, secret: true },
  ],
  submit: "Save to Vault",
};

/** A form that asks for a secret. Once answered, its values show as rows and the secret shows as hidden. */
export const SecretFormPending: Story = {
  render: (args) => <LiveForm spec={vaultLoginSpec} onRespond={args.onRespond} />,
};

export const SecretFormAnswered: Story = {
  render: (args) => (
    <LiveForm
      spec={vaultLoginSpec}
      state={answered(vaultLoginSpec, {
        actionId: "submit",
        values: { website: "console.hetzner.com", username: "ada@example.com" },
      })}
      onRespond={args.onRespond}
    />
  ),
};

/** The form of `request_api_key` with `vault`: the key, and who can use it, small next to the submit button. */
const apiKeySpec: UiFormSpec = {
  type: "form",
  title: "PrivateMail app password for the CRM sync",
  fields: [
    { id: "key", kind: "text", label: "PRIVATEMAIL_APP_PASSWORD", required: true, secret: true },
    {
      id: UI_API_KEY_SCOPE_FIELD_ID,
      kind: "segmented",
      label: "Save for",
      options: ["All agents (Vault)", "Only this agent"],
      required: true,
      value: "All agents (Vault)",
    },
  ],
  submit: "Save securely",
};

export const ApiKeyPending: Story = {
  render: (args) => <LiveForm spec={apiKeySpec} footerFieldId={UI_API_KEY_SCOPE_FIELD_ID} onRespond={args.onRespond} />,
};

