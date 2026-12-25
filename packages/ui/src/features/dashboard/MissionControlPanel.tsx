import { DEFAULT_MISSION_CONTROL_URL, parseMissionControlUrl } from "@openbot/contracts/mission-control";
import { Button, ExternalLink, IconButton, Input, Pencil, RefreshCw } from "@openbot/ui";
import { useText } from "@openbot/ui/text";
import { createEffect, createSignal, onCleanup, Show } from "solid-js";

export type MissionControlEmbedKind = "native" | "iframe" | "external";

export interface DashboardMissionControl {
  url: string | null;
  embed: MissionControlEmbedKind;
  currentUrl?: string | undefined;
  frameKey?: string | undefined;
  onSaveUrl: (url: string | null) => void;
  onReload: () => void;
  onOpenExternal: () => void;
  onNativeSlot?: ((element: HTMLElement | null) => void) | undefined;
}

export function MissionControlPanel(props: { control: DashboardMissionControl }) {
  const { t } = useText();
  const [editing, setEditing] = createSignal(false);
  const [draft, setDraft] = createSignal(props.control.url ?? DEFAULT_MISSION_CONTROL_URL);
  const [invalid, setInvalid] = createSignal(false);
  const shownUrl = () => props.control.currentUrl || props.control.url || "";

  createEffect(
    () => props.control.url,
    (url) => {
      if (!editing()) setDraft(url ?? DEFAULT_MISSION_CONTROL_URL);
    },
  );

  const save = () => {
    const next = draft().trim();
    if (next === "") {
      props.control.onSaveUrl(null);
      setInvalid(false);
      setEditing(false);
      return;
    }
    const parsed = parseMissionControlUrl(next);
    if (parsed === null) {
      setInvalid(true);
      return;
    }
    props.control.onSaveUrl(parsed);
    setInvalid(false);
    setEditing(false);
  };

  return (
    <div class="dashboard-mission">
      <div class="dashboard-mission-bar">
        <Show
          when={editing()}
          fallback={<span class="dashboard-mission-url">{shownUrl() || t("dashboard.missionControl.empty")}</span>}
        >
          <form
            class="dashboard-mission-edit"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <Input
              class="dashboard-mission-input"
              value={draft()}
              aria-label={t("dashboard.missionControl.url")}
              aria-invalid={invalid() ? "true" : undefined}
              onInput={(event) => {
                setDraft(event.currentTarget.value);
                setInvalid(false);
              }}
            />
            <Button type="submit" size="sm">
              {t("common.save")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setEditing(false);
                setInvalid(false);
                setDraft(props.control.url ?? DEFAULT_MISSION_CONTROL_URL);
              }}
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                props.control.onSaveUrl(null);
                setDraft("");
                setEditing(false);
              }}
            >
              {t("common.remove")}
            </Button>
          </form>
        </Show>
        <Show when={!editing()}>
          <div class="dashboard-mission-actions">
            <IconButton
              size="icon-sm"
              variant="ghost"
              label={t("dashboard.missionControl.reload")}
              disabled={!props.control.url}
              onClick={() => props.control.onReload()}
            >
              <RefreshCw aria-hidden="true" />
            </IconButton>
            <IconButton
              size="icon-sm"
              variant="ghost"
              label={t("dashboard.missionControl.openExternal")}
              disabled={!props.control.url}
              onClick={() => props.control.onOpenExternal()}
            >
              <ExternalLink aria-hidden="true" />
            </IconButton>
            <IconButton
              size="icon-sm"
              variant="ghost"
              label={t("dashboard.missionControl.editUrl")}
              onClick={() => {
                setDraft(props.control.url ?? DEFAULT_MISSION_CONTROL_URL);
                setEditing(true);
              }}
            >
              <Pencil aria-hidden="true" />
            </IconButton>
          </div>
        </Show>
      </div>
      <Show when={invalid()}>
        <p class="dashboard-mission-error" role="alert">
          {t("dashboard.missionControl.invalid")}
        </p>
      </Show>
      <MissionControlBody control={props.control} />
    </div>
  );
}

function MissionControlBody(props: { control: DashboardMissionControl }) {
  const { t } = useText();
  const url = () => props.control.url;
  return (
    <Show
      when={url()}
      fallback={
        <div class="dashboard-mission-empty">
          <p>{t("dashboard.missionControl.empty")}</p>
        </div>
      }
    >
      {(address) => (
        <Show
          when={props.control.embed !== "external"}
          fallback={
            <div class="dashboard-mission-empty">
              <p>{t("dashboard.missionControl.fallback")}</p>
              <Button onClick={() => props.control.onOpenExternal()}>{t("dashboard.missionControl.open")}</Button>
            </div>
          }
        >
          <Show
            when={props.control.embed === "iframe"}
            fallback={<MissionControlNativeSlot onSlot={props.control.onNativeSlot} />}
          >
            <Show when={props.control.frameKey ?? address()} keyed>
              {(_key) => (
                <iframe
                  class="dashboard-mission-frame"
                  title={t("dashboard.missionControl.title")}
                  src={address()}
                  sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                  referrerpolicy="no-referrer"
                />
              )}
            </Show>
          </Show>
        </Show>
      )}
    </Show>
  );
}

function MissionControlNativeSlot(props: { onSlot?: ((element: HTMLElement | null) => void) | undefined }) {
  onCleanup(() => props.onSlot?.(null));
  return (
    <div
      class="dashboard-mission-native"
      ref={(element) => {
        props.onSlot?.(element);
      }}
    />
  );
}
