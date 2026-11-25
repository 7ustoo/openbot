const control = JSON.parse(readFileSync(process.env.FAKE_CONTROL ?? "", "utf8"));
const partial = Number(control.partial) || 0;
const marksLists = control.markLists === true;
  const short = marksLists ? [...BUILT_IN, { modelId: `grok-list-${setups}`, name: `Grok list ${setups}` }] : BUILT_IN;
  const models = setups <= partial ? short : CATALOGUE;
