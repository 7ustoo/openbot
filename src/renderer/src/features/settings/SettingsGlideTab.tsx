import {
  type AppInfo,
  type ClientAgentModelOption,
  type ComputerUseState,
  GLIDE_AGENT_MODEL,
  GLIDE_REPLY_COLORS,
  GLIDE_REPLY_SIZES,
  type MacPermissionId,
  type MicrophoneAccess,
} from "@openbot/contracts/ipc";
import type { AppTextKey } from "@openbot/i18n";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
  Mic,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingsSection,
  SwitchField,
} from "@openbot/ui";
import { ShortcutRow } from "@openbot/ui/features/settings/KeyboardShortcutsSettings";
import { useText } from "@openbot/ui/text";
import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, For, onCleanup, onSettled, Show } from "solid-js";
import { modeShortcut, screenShortcut, selectionShortcut } from "../../global-shortcut-preference";
import { shortcutEnvironment, useShortcutOverrides } from "../../keyboard-shortcut-preference";
import { useAgents } from "../agents/agents-context";
import { MacPermissionRow, PermissionRow } from "../computer-use/ComputerUseSetup";
import { computerUsePort } from "../computer-use/computer-use-port";
import { changeGlidePreferences, glidePreferences } from "../screen-ask/glide-preference";
import { screenAskPort } from "../screen-ask/screen-ask-port";
import { useServers } from "../servers/servers-context";

const AUTOMATIC_COLOR = "automatic";
const COLOR_VALUES = [AUTOMATIC_COLOR, ...GLIDE_REPLY_COLORS] as const;
const SIZE_CHOICES: string[] = GLIDE_REPLY_SIZES.map(String);
const COLOR_CHOICES: string[] = [...COLOR_VALUES];
const CURRENT_AGENT = ":current";
const GLIDE_PROVIDERS = new Set(["codex", "claude"]);

const SIZE_LABEL = {
  14: "settings.glide.replySize.small",
  18: "settings.glide.replySize.medium",
  24: "settings.glide.replySize.large",
  32: "settings.glide.replySize.huge",
} as const satisfies Record<(typeof GLIDE_REPLY_SIZES)[number], AppTextKey>;

const COLOR_LABEL = {
  [AUTOMATIC_COLOR]: "settings.glide.replyColor.automatic",
  "#FFFFFF": "settings.glide.replyColor.white",
  "#FFD60A": "settings.glide.replyColor.yellow",
  "#64D2FF": "settings.glide.replyColor.blue",
  "#30D158": "settings.glide.replyColor.green",
  "#FF9F0A": "settings.glide.replyColor.orange",
  "#FF6482": "settings.glide.replyColor.pink",
} as const satisfies Record<(typeof COLOR_VALUES)[number], AppTextKey>;

function sizeLabel(value: string): AppTextKey {
  const size = GLIDE_REPLY_SIZES.find((choice) => String(choice) === value);
  return size ? SIZE_LABEL[size] : SIZE_LABEL[18];
}

function colorLabel(value: string): AppTextKey {
  const color = COLOR_VALUES.find((choice) => choice === value);
  return color ? COLOR_LABEL[color] : COLOR_LABEL[AUTOMATIC_COLOR];
}

function glideModels(options: readonly ClientAgentModelOption[], provider: string | undefined) {
  if (!provider || !GLIDE_PROVIDERS.has(provider)) return [];
  return options.filter(
    (option) =>
      option.provider === provider &&
      option.listing !== "kept" &&
      option.listing !== "older" &&
      (option.inputs === undefined || option.inputs.includes("image")),
  );
}

function GlideAgentAndModel(props: { selectMount?: HTMLElement | undefined }): JSX.Element {
  const { t } = useText();
  const { activeServerId } = useServers();
  const { agentList, activeAgent, modelOptions, userHiddenAgentIds } = useAgents();
  const preferences = glidePreferences;
  const agents = createMemo(() => {
    const hidden = userHiddenAgentIds();
    return agentList().filter((agent) => !hidden.has(agent.id));
  });
  const chosenAgent = createMemo(() => {
    const chosen = preferences().agent;
    if (chosen?.serverId !== activeServerId()) return undefined;
    return agents().find((agent) => agent.id === chosen.agentId);
  });
  const glideAgent = () => chosenAgent() ?? activeAgent();
  const models = createMemo(() => glideModels(modelOptions(), glideAgent()?.provider));
  const agentChoices = createMemo(() => [CURRENT_AGENT, ...agents().map((agent) => agent.id)]);
  const modelChoices = createMemo(() => {
    const ids = models().map((option) => option.id);
    const saved = preferences().model;
    const kept = saved === GLIDE_AGENT_MODEL || ids.includes(saved) ? [] : [saved];
    return [GLIDE_AGENT_MODEL, ...kept, ...ids.filter((id) => id !== GLIDE_AGENT_MODEL)];
  });
  const glideModel = createMemo(() => {
    const saved = preferences().model;
    const id = saved === GLIDE_AGENT_MODEL ? glideAgent()?.model : saved;
    return models().find((option) => option.id === id);
  });
  const fastModeAvailable = () => glideModel()?.provider === "codex" && !!glideModel()?.fastServiceTier;
  const agentText = (value: string) =>
    agents().find((agent) => agent.id === value)?.name ?? t("settings.glide.agent.current");
  const modelText = (value: string) =>
    value === GLIDE_AGENT_MODEL
      ? t("settings.glide.model.agent")
      : (models().find((option) => option.id === value)?.name ?? value);
  function chooseAgent(value: string): void {
    const serverId = activeServerId();
    const agent = value === CURRENT_AGENT || !serverId ? null : { serverId, agentId: value };
    changeGlidePreferences({ agent, model: GLIDE_AGENT_MODEL });
  }

  return (
    <SettingsSection title={t("settings.glide.choice.title")}>
      <ItemGroup class="settings-modal-card">
        <Item data-settings-row="settings.glide.agent.title" class="settings-modal-row">
          <ItemContent>
            <ItemTitle>{t("settings.glide.agent.title")}</ItemTitle>
            <ItemDescription>{t("settings.glide.agent.description")}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <GlideSelect
              value={chosenAgent()?.id ?? CURRENT_AGENT}
              choices={agentChoices()}
              text={agentText}
              label={t("settings.glide.agent.title")}
              mount={props.selectMount}
              onChange={chooseAgent}
            />
          </ItemActions>
        </Item>
        <Item data-settings-row="settings.glide.model.title" class="settings-modal-row">
          <ItemContent>
            <ItemTitle>{t("settings.glide.model.title")}</ItemTitle>
            <ItemDescription>{t("settings.glide.model.description")}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <GlideSelect
              value={preferences().model}
              choices={modelChoices()}
              text={modelText}
              label={t("settings.glide.model.title")}
              mount={props.selectMount}
              onChange={(model) => changeGlidePreferences({ model })}
            />
          </ItemActions>
        </Item>
        <Show when={fastModeAvailable()}>
          <SwitchField
            data-settings-row="settings.glide.fastMode.title"
            checked={preferences().fastMode}
            onChange={(fastMode) => changeGlidePreferences({ fastMode })}
            label={t("settings.glide.fastMode.title")}
            description={t("settings.glide.fastMode.description")}
          />
        </Show>
        <SwitchField
          data-settings-row="settings.glide.liveVoice.title"
          checked={preferences().liveVoice}
          onChange={(liveVoice) => changeGlidePreferences({ liveVoice })}
          label={t("settings.glide.liveVoice.title")}
          description={t("settings.glide.liveVoice.description")}
        />
      </ItemGroup>
    </SettingsSection>
  );
}

function GlideSelect(props: {
  value: string;
  choices: string[];
  text: (value: string) => string;
  label: string;
  mount: HTMLElement | undefined;
  onChange: (value: string) => void;
}): JSX.Element {
  return (
    <Select<string>
      class="settings-modal-select"
      options={props.choices}
      value={props.value}
      onChange={(value) => {
        if (value && value !== props.value) props.onChange(value);
      }}
      placement="bottom-end"
      sameWidth={false}
      itemComponent={(item) => <SelectItem item={item.item}>{props.text(item.item.rawValue)}</SelectItem>}
    >
      <SelectTrigger size="sm" aria-label={props.label}>
        <SelectValue<string>>{(state) => props.text(state.selectedOption() ?? props.value)}</SelectValue>
      </SelectTrigger>
      <SelectContent mount={props.mount} />
    </Select>
  );
}

function GlidePermissions(): JSX.Element {
  const { t } = useText();
  const [permissions, setPermissions] = createSignal<ComputerUseState["permissions"]>([]);
  const [microphone, setMicrophone] = createSignal<MicrophoneAccess>("unknown");
  const [busy, setBusy] = createSignal<MacPermissionId | "microphone" | null>(null);
  let disposed = false;

  function show(state: ComputerUseState): void {
    if (!disposed) setPermissions(state.permissions);
  }
  function showMicrophone(access: MicrophoneAccess): void {
    if (!disposed) setMicrophone(access);
  }
  function load(): void {
    void computerUsePort()
      .computerUse.getState()
      .then(show, () => undefined);
    void screenAskPort()
      .screenAsk.microphoneAccess()
      .then(showMicrophone, () => undefined);
  }
  async function openPermission(permission: MacPermissionId): Promise<void> {
    if (busy()) return;
    setBusy(permission);
    try {
      show(await computerUsePort().computerUse.openPermissionPane(permission));
    } catch {
      load();
    } finally {
      if (!disposed) setBusy(null);
    }
  }
  async function openMicrophone(): Promise<void> {
    if (busy()) return;
    setBusy("microphone");
    try {
      showMicrophone(await screenAskPort().screenAsk.requestMicrophone());
    } catch {
      load();
    } finally {
      if (!disposed) setBusy(null);
    }
  }
  window.addEventListener("focus", load);
  onSettled(load);
  onCleanup(() => {
    disposed = true;
    window.removeEventListener("focus", load);
  });

  return (
    <SettingsSection
      data-settings-row="settings.glide.permissions.title"
      title={t("settings.glide.permissions.title")}
      description={t("settings.glide.permissions.description")}
    >
      <ItemGroup class="settings-modal-card computer-use-card computer-use-permission-list">
        <For each={permissions()}>
          {(permission) => (
            <MacPermissionRow
              permission={permission}
              busy={busy() === permission.id}
              disabled={busy() !== null}
              stillMissing={false}
              onOpen={(id) => void openPermission(id)}
            />
          )}
        </For>
        <PermissionRow
          icon={Mic}
          title={t("settings.glide.microphone.title")}
          description={t("settings.glide.microphone.description")}
          granted={microphone() === "granted"}
          busy={busy() === "microphone"}
          disabled={busy() !== null}
          onOpen={() => void openMicrophone()}
        />
      </ItemGroup>
    </SettingsSection>
  );
}

export function SettingsGlideTab(props: {
  platform: AppInfo["platform"] | undefined;
  selectMount?: HTMLElement | undefined;
}): JSX.Element {
  const { t } = useText();
  const overrides = useShortcutOverrides();
  const environment = shortcutEnvironment();
  const preferences = glidePreferences;
  const color = () => preferences().replyColor ?? AUTOMATIC_COLOR;
  const mac = () => props.platform === "darwin";

  return (
    <>
      <SettingsSection title={t("settings.shortcuts.section")}>
        <ItemGroup class="settings-modal-card">
          <ShortcutRow
            command="screenMode"
            environment={environment}
            overrides={overrides()}
            screenAsk={screenShortcut.settings()}
            screenMode={modeShortcut.settings()}
            readSelection={selectionShortcut.settings()}
            onChange={(key) => modeShortcut.change(key)}
          />
        </ItemGroup>
      </SettingsSection>

      <Show when={mac()}>
        <GlidePermissions />
      </Show>

      <SettingsSection title={t("settings.glide.start.title")}>
        <ItemGroup class="settings-modal-card">
          <SwitchField
            data-settings-row="settings.glide.start.microphone.title"
            checked={preferences().microphone}
            onChange={(microphone) => changeGlidePreferences({ microphone })}
            label={t("settings.glide.start.microphone.title")}
            description={t("settings.glide.start.microphone.description")}
          />
          <SwitchField
            data-settings-row="settings.glide.start.screen.title"
            checked={preferences().screen}
            onChange={(screen) => changeGlidePreferences({ screen })}
            label={t("settings.glide.start.screen.title")}
            description={t("settings.glide.start.screen.description")}
          />
        </ItemGroup>
      </SettingsSection>

      <SettingsSection title={t("settings.glide.reply.title")}>
        <ItemGroup class="settings-modal-card">
          <Item data-settings-row="settings.glide.replySize.title" class="settings-modal-row">
            <ItemContent>
              <ItemTitle>{t("settings.glide.replySize.title")}</ItemTitle>
              <ItemDescription>{t("settings.glide.replySize.description")}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <GlideSelect
                value={String(preferences().replySize)}
                choices={SIZE_CHOICES}
                text={(value) => t(sizeLabel(value))}
                label={t("settings.glide.replySize.title")}
                mount={props.selectMount}
                onChange={(value) => changeGlidePreferences({ replySize: Number(value) })}
              />
            </ItemActions>
          </Item>
          <Item data-settings-row="settings.glide.replyColor.title" class="settings-modal-row">
            <ItemContent>
              <ItemTitle>{t("settings.glide.replyColor.title")}</ItemTitle>
              <ItemDescription>{t("settings.glide.replyColor.description")}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <GlideSelect
                value={color()}
                choices={COLOR_CHOICES}
                text={(value) => t(colorLabel(value))}
                label={t("settings.glide.replyColor.title")}
                mount={props.selectMount}
                onChange={(value) => changeGlidePreferences({ replyColor: value === AUTOMATIC_COLOR ? null : value })}
              />
            </ItemActions>
          </Item>
        </ItemGroup>
      </SettingsSection>

      <GlideAgentAndModel selectMount={props.selectMount} />
    </>
  );
}
