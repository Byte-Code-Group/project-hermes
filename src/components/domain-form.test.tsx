import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DomainForm } from "./domain-form";

describe("DomainForm", () => {
  it("submits the domain and shows errors", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, error: "Domain acme.com is already registered" });
    render(<DomainForm action={action} />);

    await userEvent.type(screen.getByLabelText(/domain/i), "acme.com");
    await userEvent.click(screen.getByRole("button", { name: /add domain/i }));

    expect((action.mock.calls[0][1] as FormData).get("domain")).toBe("acme.com");
    expect(await screen.findByRole("alert")).toHaveTextContent("already registered");
  });
});
