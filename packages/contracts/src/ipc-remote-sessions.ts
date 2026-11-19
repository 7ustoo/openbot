import { isOneOf } from "./runtime-values";

export const REMOTE_NETWORK_ROUTES = ["openbot", "private"] as const;
export type RemoteNetworkRoute = (typeof REMOTE_NETWORK_ROUTES)[number];
export const DEFAULT_REMOTE_NETWORK_ROUTE: RemoteNetworkRoute = "openbot";

export function isRemoteNetworkRoute(value: unknown): value is RemoteNetworkRoute {
  return isOneOf(REMOTE_NETWORK_ROUTES, value);
}

export interface RemoteNetworkRoutePreference {
  route: RemoteNetworkRoute;
}

export interface RemoteNetworkRouteState extends RemoteNetworkRoutePreference {
  tailscaleConnected: boolean;
}
