  await conversation.getByRole("heading", { level: 1, name: /^Research / }).waitFor({ timeout: TIMEOUT_MS });
  await conversation.getByRole("article").first().waitFor({ timeout: TIMEOUT_MS });
