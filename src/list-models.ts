import { resolveProvider } from './services/llm/models.js';
import { config } from './config.js';

/**
 * Print the model ids the configured endpoint currently serves. The provider is
 * the only authority on this list, so it is queried rather than hard-coded: an
 * unknown `LLM_MODEL` is answered with an HTTP 400 by the endpoint itself, and a
 * checked-in whitelist would only block a model the provider has since added.
 */
const modelIds = await resolveProvider().listModels({
  apiKey: config.llmApiKey,
  baseUrl: config.llmBaseUrl,
});
for (const modelId of modelIds) {
  console.log(modelId === config.llmModel ? `${modelId}  <- LLM_MODEL` : modelId);
}
