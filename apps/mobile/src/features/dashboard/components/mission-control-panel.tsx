import { DEFAULT_MISSION_CONTROL_URL, parseMissionControlUrl } from "@openbot/contracts/mission-control";
import * as Linking from "expo-linking";
import { Button, Typography } from "heroui-native";
import { useThemeColor } from "heroui-native/hooks";
import { useRef, useState } from "react";
import { TextInput, View } from "react-native";
import { WebView } from "react-native-webview";
import { saveMissionControlUrl, useMissionControlUrl } from "@/features/dashboard/model/mission-control-store";
import { useText } from "@/shared/lib/text";
import { typeScale } from "@/shared/lib/type-scale";
import { ExternalLink, Pencil, RefreshCw } from "@/shared/ui/icons";

export function MissionControlPanel() {
  const { t } = useText();
  const url = useMissionControlUrl((state) => state.url);
  const webView = useRef<WebView<object>>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(url ?? DEFAULT_MISSION_CONTROL_URL);
  const [invalid, setInvalid] = useState(false);
  const [currentUrl, setCurrentUrl] = useState(url ?? "");
  const [reloadKey, setReloadKey] = useState(0);
  const [foreground, muted, background] = useThemeColor(["foreground", "muted", "background"]);

  const save = () => {
    const next = draft.trim();
    if (next === "") {
      saveMissionControlUrl(null);
      setInvalid(false);
      setEditing(false);
      return;
    }
    const parsed = parseMissionControlUrl(next);
    if (parsed === null) {
      setInvalid(true);
      return;
    }
    saveMissionControlUrl(parsed);
    setCurrentUrl(parsed);
    setInvalid(false);
    setEditing(false);
    setReloadKey((value) => value + 1);
  };

  return (
    <View className="flex-1" style={{ backgroundColor: String(background) }}>
      <View className="flex-row items-center gap-2 px-4 py-2">
        {editing ? (
          <View className="min-w-0 flex-1 gap-2">
            <TextInput
              value={draft}
              onChangeText={(value) => {
                setDraft(value);
                setInvalid(false);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              accessibilityLabel={t("dashboard.missionControl.url")}
              placeholder={DEFAULT_MISSION_CONTROL_URL}
              placeholderTextColor={String(muted)}
              style={{ color: String(foreground), ...typeScale.body }}
            />
            {invalid ? (
              <Typography.Paragraph className="text-danger-text">
                {t("dashboard.missionControl.invalid")}
              </Typography.Paragraph>
            ) : null}
            <View className="flex-row gap-2">
              <Button size="sm" onPress={save}>
                <Button.Label>{t("common.save")}</Button.Label>
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => {
                  setEditing(false);
                  setInvalid(false);
                  setDraft(url ?? DEFAULT_MISSION_CONTROL_URL);
                }}
              >
                <Button.Label>{t("common.cancel")}</Button.Label>
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => {
                  saveMissionControlUrl(null);
                  setDraft("");
                  setEditing(false);
                }}
              >
                <Button.Label>{t("common.remove")}</Button.Label>
              </Button>
            </View>
          </View>
        ) : (
          <>
            <Typography.Paragraph className="min-w-0 flex-1 text-muted" numberOfLines={1} style={typeScale.caption}>
              {currentUrl || url || t("dashboard.missionControl.empty")}
            </Typography.Paragraph>
            <Button
              size="sm"
              variant="ghost"
              isDisabled={!url}
              accessibilityLabel={t("dashboard.missionControl.reload")}
              onPress={() => {
                webView.current?.reload();
                setReloadKey((value) => value + 1);
              }}
            >
              <RefreshCw color={String(foreground)} size={16} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              isDisabled={!url}
              accessibilityLabel={t("dashboard.missionControl.openExternal")}
              onPress={() => {
                if (url) void Linking.openURL(url);
              }}
            >
              <ExternalLink color={String(foreground)} size={16} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              accessibilityLabel={t("dashboard.missionControl.editUrl")}
              onPress={() => {
                setDraft(url ?? DEFAULT_MISSION_CONTROL_URL);
                setEditing(true);
              }}
            >
              <Pencil color={String(foreground)} size={16} />
            </Button>
          </>
        )}
      </View>
      {url ? (
        <WebView
          ref={webView}
          key={`${url}-${reloadKey}`}
          source={{ uri: url }}
          originWhitelist={["http://*", "https://*"]}
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          domStorageEnabled
          javaScriptEnabled
          setSupportMultipleWindows={false}
          onNavigationStateChange={(state) => {
            if (state.url) setCurrentUrl(state.url);
          }}
          style={{ flex: 1, backgroundColor: "transparent" }}
        />
      ) : (
        <View className="flex-1 items-center justify-center px-6">
          <Typography.Paragraph className="text-center text-text-secondary">
            {t("dashboard.missionControl.empty")}
          </Typography.Paragraph>
        </View>
      )}
    </View>
  );
}
