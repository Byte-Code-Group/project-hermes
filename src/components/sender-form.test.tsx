import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SenderForm } from "./sender-form";

describe("SenderForm", () => {
  it("submits the address and display name", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true, message: "Sender added" });
    render(<SenderForm action={action} verifiedDomains={["acme.com"]} />);

    await userEvent.type(screen.getByLabelText(/email/i), "news@acme.com");
    await userEvent.type(screen.getByLabelText(/display name/i), "Acme News");
    await userEvent.click(screen.getByRole("button", { name: /add sender/i }));

    const formData: FormData = action.mock.calls[0][1];
    expect(formData.get("email")).toBe("news@acme.com");
    expect(formData.get("name")).toBe("Acme News");
    expect(await screen.findByRole("status")).toHaveTextContent("Sender added");
  });

  it("explains that a verified domain is needed first", () => {
    render(<SenderForm action={vi.fn()} verifiedDomains={[]} />);
    expect(screen.getByText(/verify a domain/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add sender/i })).toBeDisabled();
  });
});
