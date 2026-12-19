import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

// SDK simulado: cada test fija qué devuelve parse().
const parse = vi.fn();
const betaParse = vi.fn();
vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error { status?: number; type?: string; constructor(status?: number) { super("api"); this.status = status; } }
  class RateLimitError extends APIError {}
  class Anthropic {
    static APIError = APIError;
    static RateLimitError = RateLimitError;
    messages = { parse };
    beta = { messages: { parse: betaParse } };
  }
  return { default: Anthropic };
});

const schema = z.object({ answer: z.string() });
const base = { system: "s", user: "u", schema, mock: () => ({ answer: "mock" }) };

describe("runStructured", () => {
  beforeEach(() => {
    vi.resetModules();
    parse.mockReset();
    betaParse.mockReset();
    process.env.ANTHROPIC_API_KEY = "test";
    delete process.env.AI_MOCK;
  });
  afterEach(() => { delete process.env.ANTHROPIC_API_KEY; });

  it("returns 'unavailable' without a key and without mock", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const { runStructured } = await import("@/lib/ai/client");
    expect(await runStructured({ ...base, tier: "fast" })).toEqual({ ok: false, error: "unavailable" });
    expect(parse).not.toHaveBeenCalled();
  });

  it("uses the mock when AI_MOCK=1", async () => {
    process.env.AI_MOCK = "1";
    const { runStructured } = await import("@/lib/ai/client");
    expect(await runStructured({ ...base, tier: "fast" })).toEqual({ ok: true, data: { answer: "mock" } });
  });

  it("fast tier: returns parsed output with the fast model and low effort", async () => {
    parse.mockResolvedValue({ stop_reason: "end_turn", parsed_output: { answer: "hola" } });
    const { runStructured, MODELS } = await import("@/lib/ai/client");
    expect(await runStructured({ ...base, tier: "fast" })).toEqual({ ok: true, data: { answer: "hola" } });
    const args = parse.mock.calls[0][0];
    expect(args.model).toBe(MODELS.fast);
    expect(args.output_config.effort).toBe("low");
  });

  it("smart tier: uses server-side fallbacks", async () => {
    betaParse.mockResolvedValue({ stop_reason: "end_turn", parsed_output: { answer: "plan" } });
    const { runStructured, MODELS } = await import("@/lib/ai/client");
    expect((await runStructured({ ...base, tier: "smart" })).ok).toBe(true);
    const args = betaParse.mock.calls[0][0];
    expect(args.model).toBe(MODELS.smart);
    expect(args.fallbacks).toBe("default");
    expect(args.betas).toContain("server-side-fallback-2026-07-01");
  });

  it("checks stop_reason before reading content", async () => {
    const { runStructured } = await import("@/lib/ai/client");
    parse.mockResolvedValueOnce({ stop_reason: "refusal", parsed_output: null });
    expect(await runStructured({ ...base, tier: "fast" })).toEqual({ ok: false, error: "refused" });
    parse.mockResolvedValueOnce({ stop_reason: "max_tokens", parsed_output: null });
    expect(await runStructured({ ...base, tier: "fast" })).toEqual({ ok: false, error: "truncated" });
    parse.mockResolvedValueOnce({ stop_reason: "end_turn", parsed_output: { wrong: 1 } });
    expect(await runStructured({ ...base, tier: "fast" })).toEqual({ ok: false, error: "invalid_output" });
  });

  it("maps API errors without leaking content", async () => {
    const sdk = (await import("@anthropic-ai/sdk")).default as unknown as { RateLimitError: new (s: number) => Error; APIError: new (s: number) => Error };
    const { runStructured } = await import("@/lib/ai/client");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const secret = { ...base, user: "me siento fatal hoy" };
    parse.mockRejectedValueOnce(new sdk.RateLimitError(429));
    expect(await runStructured({ ...secret, tier: "fast" })).toEqual({ ok: false, error: "busy" });
    parse.mockRejectedValueOnce(new sdk.APIError(500));
    expect(await runStructured({ ...secret, tier: "fast" })).toEqual({ ok: false, error: "unavailable" });
    expect(JSON.stringify(spy.mock.calls)).not.toContain("fatal"); // el contenido del usuario no aparece en logs
  });
});
