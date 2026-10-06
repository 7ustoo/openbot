import { runApiEffect } from "../src/server/effect-runtime";
    const result = await runApiEffect(marketplace.list({ limit: 2, ...(cursor ? { cursor } : {}) }));
