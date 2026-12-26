export function completion(content: string, reason = 'stop'): Response {
  return new Response(
    JSON.stringify({
      id: 'completion-retry',
      created: 1,
      model: 'deepseek-v4-flash',
      choices: [{ index: 0, finish_reason: reason, message: { role: 'assistant', content } }],
      usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 },
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
}
