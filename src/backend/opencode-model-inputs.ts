import { readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { CUSTOM_PROVIDER_DEFAULT_INPUTS, customModelKey } from "@openbot/contracts/ipc";
import { Option, Schema } from "effect";
import { openCodeUserModelInputs } from "./opencode-agent-defaults";
import type { CustomProviderConfig, CustomProviderSource } from "./opencode-config";

type SavedModel = CustomProviderConfig["models"][number];
type ModelListing = (provider: string, model: string) => boolean;

const decodeCatalog = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Record(
      Schema.String,
      Schema.Struct({ models: Schema.optionalKey(Schema.Record(Schema.String, Schema.Unknown)) }),
    ),
  ),
);

let loadedCatalog: { readonly source: string; readonly lists: ModelListing } | null = null;

function firstMajorCatalog(env: NodeJS.ProcessEnv, home: string): ModelListing {
  const file =
    env.OPENCODE_MODELS_PATH || join(env.XDG_CACHE_HOME?.trim() || join(home, ".cache"), "opencode", "models.json");
  try {
    const source = `${file}\n${statSync(file).mtimeMs}`;
    if (loadedCatalog?.source === source) return loadedCatalog.lists;
    const catalog = Option.getOrElse(decodeCatalog(readFileSync(file, "utf8")), () => ({}));
    const models = new Set(
      Object.entries(catalog).flatMap(([provider, entry]) =>
        Object.keys(entry.models ?? {}).map((model) => `${provider}/${model}`),
      ),
    );
    const lists: ModelListing = (provider, model) => models.has(`${provider}/${model}`);
    loadedCatalog = { source, lists };
    return lists;
  } catch {
    return () => false;
  }
}

export function withOpenCodeDefaultInputs(
  source: CustomProviderSource,
  cliVersion: string,
  env: NodeJS.ProcessEnv,
  home = homedir(),
): CustomProviderSource {
  return () => {
    const providers = source();
    if (providers.every((provider) => provider.models.every((model) => model.inputs !== undefined))) return providers;
    const userInputs = openCodeUserModelInputs(env, home);
    const allowsImagesByDefault = Number.parseInt(cliVersion, 10) >= 2;
    const inCatalog = allowsImagesByDefault ? () => true : firstMajorCatalog(env, home);
    const withInputs = (provider: CustomProviderConfig, model: SavedModel): SavedModel => {
      if (model.inputs !== undefined) return model;
      const listed = userInputs(provider.id, customModelKey(provider.id, model.id));
      if (listed ? listed.includes("image") : inCatalog(provider.id, model.id)) return model;
      const defaults = CUSTOM_PROVIDER_DEFAULT_INPUTS.opencode;
      return { ...model, inputs: listed?.includes("pdf") ? [...defaults, "pdf"] : [...defaults] };
    };
    return providers.map((provider) => ({
      ...provider,
      models: provider.models.map((model) => withInputs(provider, model)),
    }));
  };
}
