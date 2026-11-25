import { AGENT_PROVIDERS } from "@openbot/contracts/ipc";
const FALLBACK = "grok-4.6";
  toolCanUseTab: () => false,
  oneStartWithoutModel?: { setups: string[][]; model: string | undefined };
async function restartGrok(partial: number, markLists = false): Promise<Set<number>> {
  writeFileSync(controlPath, JSON.stringify({ partial, markLists }));
  await waitFor("the restart to end", async () => {
    const row = agents.getStatus().providers?.find((provider) => provider.id === "grok");
    return row !== undefined && !row.restartPending;
  });
const listMark = () => agents.listModels().find((model) => model.id.startsWith("grok-list-"))?.id;
  const once = await restartGrok(Number.MAX_SAFE_INTEGER, true);
  const startMark = await waitFor("the first list of the start", async () => listMark());
  await waitFor("OpenBot to read the list again", async () => {
    const mark = listMark();
    return mark !== undefined && mark !== startMark;
  });
  const onceLists = (await setups()).filter((line) => !once.has(line.pid)).map((line) => line.models);
  report.oneStartWithoutModel = { setups: onceLists, model: modelOf(agent.id) };
  assert.equal(report.oneStartWithoutModel.model, MODEL, "One start whose lists all lack the model keeps it.");
  assert.equal(report.restartWithoutModel.model, FALLBACK, "A model that two starts lack still moves.");
  assert.ok(report.restartWithoutModel.setups.length >= 2, "The agent moves only after Grok is asked again.");
