    const result = await marketplace.list({ limit: 2, ...(cursor ? { cursor } : {}) });
