import { AGENT_PROVIDERS } from "@openbot/contracts/ipc";
const FALLBACK = "grok-4.6";
const MODEL_READS_PER_START = 3;
  cwd: string;
  toolCanUseTab: () => false,
  oneStartWithoutModel?: { setups: string[][]; model: string | undefined };
async function everyStartReadModelsAgain(agentFolder: string) {
  await waitFor("each start to read the models again", async () => {
    const reads = (await setups()).filter((line) => line.cwd !== agentFolder);
    return reads.length === MODEL_READS_PER_START * new Set(reads.map((line) => line.pid)).size;
  });
}

async function restartGrok(
  agentFolder: string,
  partial: number,
  options: { markLists?: boolean; whileStartReadsAgain?: boolean } = {},
): Promise<Set<number>> {
  if (!options.whileStartReadsAgain) await everyStartReadModelsAgain(agentFolder);
  writeFileSync(controlPath, JSON.stringify({ partial, markLists: options.markLists === true }));
  await waitFor("the restart to end", async () => {
    const row = agents.getStatus().providers?.find((provider) => provider.id === "grok");
    return row !== undefined && !row.restartPending;
  });
const listMark = () => agents.listModels().find((model) => model.id.startsWith("grok-list-"))?.id;
  const late = await restartGrok(agent.workspacePath, 2);
  const first = await restartGrok(agent.workspacePath, Number.MAX_SAFE_INTEGER);
  const second = await restartGrok(agent.workspacePath, 3, { whileStartReadsAgain: true });
  const once = await restartGrok(agent.workspacePath, Number.MAX_SAFE_INTEGER, { markLists: true });
  const startMark = await waitFor("the first list of the start", async () => listMark());
  await waitFor("OpenBot to read the list again", async () => {
    const mark = listMark();
    return mark !== undefined && mark !== startMark;
  });
  const onceLists = (await setups()).filter((line) => !once.has(line.pid)).map((line) => line.models);
  const gone = await restartGrok(agent.workspacePath, Number.MAX_SAFE_INTEGER);
  report.oneStartWithoutModel = { setups: onceLists, model: modelOf(agent.id) };
  assert.equal(report.oneStartWithoutModel.model, MODEL, "One start whose lists all lack the model keeps it.");
  assert.equal(report.restartWithoutModel.model, FALLBACK, "A model that two starts lack still moves.");
  assert.ok(report.restartWithoutModel.setups.length >= 2, "The agent moves only after Grok is asked again.");
