### Fixed

- A workflow AI step now runs on the model that you chose when only another connected account of the same provider has that model. Before, the step used the default account and silently ran on a different model. When the provider has other accounts that OpenBot can switch to and none of them can run the model, the step now stops with "The model of this step is not available" instead of using a different model. OpenBot does not switch to an account that pays by API key or that you left out of the account pool.
