import * as SecureStore from "expo-secure-store";

const key = "openbot.mobile.android-notification-permission-asked.v1";

export async function permissionAsked(): Promise<boolean> {
  return SecureStore.getItemAsync(key).then(
    (value) => value !== null,
    () => true,
  );
}

export async function rememberPermissionAsked(): Promise<void> {
  await SecureStore.setItemAsync(key, "true").catch(() => undefined);
}
