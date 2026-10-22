import { beforeEach, describe, expect, it, vi } from "vitest";

const unsubscribe = vi.fn();
vi.mock("@/server/services", () => ({
  getServices: () => ({ contacts: { unsubscribe } }),
}));

const { POST } = await import("./route");

function call(token: string) {
  return POST(new Request(`http://x/api/unsubscribe/${token}`, { method: "POST" }), {
    params: Promise.resolve({ token }),
  });
}

describe("POST /api/unsubscribe/[token] (RFC 8058 one-click)", () => {
  beforeEach(() => unsubscribe.mockReset());

  it("unsubscribes and returns 200", async () => {
    unsubscribe.mockResolvedValue({ ok: true, email: "a@x.com" });
    const res = await call("tok");
    expect(res.status).toBe(200);
    expect(unsubscribe).toHaveBeenCalledWith("tok");
  });

  it("returns 400 for an invalid token", async () => {
    unsubscribe.mockResolvedValue({ ok: false });
    expect((await call("bad")).status).toBe(400);
  });
});
