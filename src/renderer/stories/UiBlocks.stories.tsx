import { UI_API_KEY_SCOPE_FIELD_ID, uiBlockOutcomeText } from "@openbot/contracts/ui-blocks";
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

const longSegmentedFormSpec: UiFormSpec = {
  type: "form",
  title: "Publish the car finder",
  fields: [
    {
      id: "live",
      kind: "segmented",
      label: "Show the live animation during",
      options: ["The agent's search for a matching car", "The review of one listing", "Both"],
    },
    {
      id: "audience",
      kind: "segmented",
      label: "Who can open the public agent",
      options: ["All accounts that bought a pack, also with no recipe", "Everyone", "I will decide after the test"],
    },
  ],
  submit: "Confirm",
};

  onSkip?: () => void;
        onSkip={() => setState({ status: "closed" })}
const LiveQuick = live<UiQuickRepliesSpec>(UiChoiceBlock);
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

export const PlanCountdown: Story = {
  render: (args) => (
    <LiveConfirm
      spec={planSpec}
      state={{ status: "pending", autoAnswer: { actionId: "start", at: new Date(Date.now() + 10_000).toISOString() } }}
      onRespond={args.onRespond}
    />
  ),
};

const emailFields = [
  { label: "From", value: "support@acme.test" },
  { label: "To", value: "dana@client.test" },
  { label: "Subject", value: "Your order shipped" },
];

const emailPreview = "Hi Dana,\n\nYour order left our warehouse today. It arrives on Thursday.\n\nAcme Support";

const emailAskSpec: UiConfirmSpec = {
  type: "confirm",
  title: "Send this email?",
  fields: emailFields,
  preview: emailPreview,
  actions: [
    { id: "send", label: "Send email", style: "primary", confirm: true },
    { id: "send-always", label: "Send, don't ask again", confirm: true },
    { id: "cancel", label: "Don't send" },
  ],
};

const emailAutomaticSpec: UiConfirmSpec = {
  type: "confirm",
  title: "Sending this email",
  fields: emailFields,
  preview: emailPreview,
  actions: [
    { id: "send", label: "Send email", style: "primary", confirm: true },
    { id: "cancel", label: "Don't send" },
  ],
};

export const EmailSendAsk: Story = {
  render: (args) => <LiveConfirm spec={emailAskSpec} onRespond={args.onRespond} />,
};

export const EmailSendCountdown: Story = {
  render: (args) => (
    <LiveConfirm
      spec={emailAutomaticSpec}
      state={{ status: "pending", autoAnswer: { actionId: "send", at: new Date(Date.now() + 10_000).toISOString() } }}
      onRespond={args.onRespond}
    />
  ),
};

export const EmailSendAutoSent: Story = {
  render: (args) => (
    <LiveConfirm
      spec={emailAutomaticSpec}
      state={{
        ...answered(emailAutomaticSpec, { actionId: "send" }),
        autoAnswer: { actionId: "send", at: new Date().toISOString(), done: true, allowed: true },
      }}
      onRespond={args.onRespond}
    />
  ),
};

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

export const FormLongSegmentedOptions: Story = {
  render: (args) => <LiveForm spec={longSegmentedFormSpec} onRespond={args.onRespond} />,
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
  render: (args) => <LiveForm spec={apiKeySpec} onRespond={args.onRespond} />,
};

