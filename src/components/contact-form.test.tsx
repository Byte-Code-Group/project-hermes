import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ContactForm } from "./contact-form";

describe("ContactForm", () => {
  it("submits the fields to the action", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true, message: "Contact added" });
    render(<ContactForm action={action} />);

    await userEvent.type(screen.getByLabelText(/email/i), "ana@example.com");
    await userEvent.type(screen.getByLabelText(/first name/i), "Ana");
    await userEvent.click(screen.getByRole("button", { name: /add contact/i }));

    const formData: FormData = action.mock.calls[0][1];
    expect(formData.get("email")).toBe("ana@example.com");
    expect(formData.get("firstName")).toBe("Ana");
    expect(await screen.findByRole("status")).toHaveTextContent("Contact added");
  });

  it("shows the error returned by the action", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, error: "Contact already exists" });
    render(<ContactForm action={action} />);

    await userEvent.type(screen.getByLabelText(/email/i), "ana@example.com");
    await userEvent.click(screen.getByRole("button", { name: /add contact/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Contact already exists");
  });
});
