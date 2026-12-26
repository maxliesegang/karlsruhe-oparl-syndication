import { LlmClient } from '../src/services/llm/client.js';
import { expect, it, vi } from 'vitest';
import { completion } from './llm-completion.js';
import { JsonMeetingDigestWriter } from '../src/services/llm/tasks/meeting-digest-writer.js';
import { JsonPaperLocationJudge } from '../src/services/llm/tasks/paper-location-judge.js';

const options = {
  apiKey: 'test',
  baseUrl: 'https://example.test/v1/',
  model: 'primary',
  timeoutMs: 1000,
};
const request = { sessionId: 'session', heading: 'TOP', sourceText: 'Text' };

it('retries truncated and incomplete digests even when their JSON parses', async () => {
  const body = { overview: 'Vorschau.', highlights: ['TOP 1: Text.'] };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(completion(JSON.stringify(body), 'length'))
    .mockResolvedValueOnce(completion('{}'))
    .mockResolvedValueOnce(completion(JSON.stringify(body)));
  const writer = new JsonMeetingDigestWriter(new LlmClient({ ...options, fetch }));
  expect(await writer.write(request)).toEqual(body);
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('records the fallback model after three unusable location answers', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(completion(''))
    .mockResolvedValueOnce(completion(''))
    .mockResolvedValueOnce(completion(''))
    .mockResolvedValueOnce(completion('{"units":[],"places":[]}'));
  const judge = new JsonPaperLocationJudge(
    new LlmClient({ ...options, fetch, fallbackModel: 'fallback' }),
  );
  expect(await judge.judge({ ...request, contextText: '', candidates: [] })).toMatchObject({
    model: 'fallback',
    places: {},
  });
  expect(fetch).toHaveBeenCalledTimes(4);
});
