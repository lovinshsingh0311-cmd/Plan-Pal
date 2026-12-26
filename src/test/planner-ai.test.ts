// Provider calls are mocked: these checks never contact Gemini or create user accounts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError } from '@google/genai';
const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock('@google/genai', () => ({
  GoogleGenAI: class { models = { generateContent }; },
  ApiError: class extends Error {
    status: number;
    constructor({ status, message }: { status: number; message: string }) { super(message); this.status = status; }
  },
}));
import { generateStructured } from '@/lib/planner.server';
describe('Gemini response handling', () => {
  beforeEach(() => { vi.stubEnv('GEMINI_API_KEY', 'mock-only'); generateContent.mockReset(); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });
  const schema = z.object({ summary: z.string() });
  it('returns a validated completed section', async () => {
    generateContent.mockResolvedValue({ candidates: [{ finishReason: 'STOP' }], text: '{"summary":"Ready"}' });
    await expect(generateStructured(schema, 'Test')).resolves.toEqual({ summary: 'Ready' });
  });
  it('rejects incomplete output rather than applying it', async () => {
    generateContent.mockResolvedValue({ candidates: [{ finishReason: 'MAX_TOKENS' }], text: '{"summary":"Partial"}' });
    await expect(generateStructured(schema, 'Test')).rejects.toThrow('existing plan is unchanged');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
  it('rejects an invalid section', async () => {
    generateContent.mockResolvedValue({ candidates: [{ finishReason: 'STOP' }], text: '{"summary":12}' });
    await expect(generateStructured(schema, 'Test')).rejects.toThrow('unexpected format');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
  const unavailable = () => new ApiError({ status: 503, message: 'Busy' });
  const ready = { candidates: [{ finishReason: 'STOP' }], text: '{"summary":"Ready"}' };
  it('retries the primary model once after an explicit 503', async () => {
    vi.useFakeTimers();
    generateContent.mockRejectedValueOnce(unavailable()).mockResolvedValueOnce(ready);
    const request = generateStructured(schema, 'Test');
    await vi.advanceTimersByTimeAsync(750);
    await expect(request).resolves.toEqual({ summary: 'Ready' });
    expect(generateContent.mock.calls.map(([args]) => args.model)).toEqual(['gemini-3.8-flash', 'gemini-3.8-flash']);
  });
  it('falls back through both backup models when preceding models are busy', async () => {
    vi.useFakeTimers();
    generateContent.mockRejectedValueOnce(unavailable()).mockRejectedValueOnce(unavailable()).mockRejectedValueOnce(unavailable()).mockResolvedValueOnce(ready);
    const request = generateStructured(schema, 'Test');
    await vi.advanceTimersByTimeAsync(4500);
    await expect(request).resolves.toEqual({ summary: 'Ready' });
    expect(generateContent.mock.calls.map(([args]) => args.model)).toEqual(['gemini-3.8-flash', 'gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-2.5-flash']);
  });
  it('stops after four unavailable attempts', async () => {
    vi.useFakeTimers();
    generateContent.mockRejectedValue(unavailable());
    const rejected = expect(generateStructured(schema, 'Test')).rejects.toThrow('primary and backup models are busy');
    await vi.advanceTimersByTimeAsync(4500);
    await rejected;
    expect(generateContent).toHaveBeenCalledTimes(4);
  });
  it.each([400, 401, 403, 429, 500])('does not replay status %s', async (status) => {
    generateContent.mockRejectedValue(new ApiError({ status, message: 'Rejected' }));
    await expect(generateStructured(schema, 'Test')).rejects.toThrow();
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
  it('does not replay an ambiguous network failure', async () => {
    generateContent.mockRejectedValue(new TypeError('Network failed'));
    await expect(generateStructured(schema, 'Test')).rejects.toThrow('Network failed');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
  it('keeps a single one-minute deadline across fallback attempts', async () => {
    vi.useFakeTimers();
    generateContent.mockRejectedValueOnce(unavailable()).mockRejectedValueOnce(unavailable()).mockImplementation(() => new Promise(() => {}));
    const rejected = expect(generateStructured(schema, 'Test')).rejects.toThrow('took too long');
    await vi.advanceTimersByTimeAsync(60000);
    await rejected;
    expect(generateContent).toHaveBeenCalledTimes(3);
    expect(generateContent.mock.calls[2]?.[0].config.abortSignal.aborted).toBe(true);
  });
  it('ends a stalled request after one minute and aborts its connection', async () => {
    vi.useFakeTimers();
    generateContent.mockImplementation(() => new Promise(() => {}));
    const request = generateStructured(schema, 'Test');
    const rejected = expect(request).rejects.toThrow('took too long');
    await vi.advanceTimersByTimeAsync(60000);
    await rejected;
    expect(generateContent.mock.calls[0]?.[0].config.abortSignal.aborted).toBe(true);
  });
});