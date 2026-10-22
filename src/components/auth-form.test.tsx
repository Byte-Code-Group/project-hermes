import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AuthForm } from "./auth-form";

describe("AuthForm", () => {
  it("asks for name only on sign up", () => {
    const { rerender } = render(<AuthForm mode="signup" action={vi.fn()} />);
    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();

    rerender(<AuthForm mode="login" action={vi.fn()} />);
    expect(screen.queryByLabelText(/name/i)).not.toBeInTheDocument();
  });

  it("submits credentials and shows errors", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, error: "Invalid email or password" });
    render(<AuthForm mode="login" action={action} />);

    await userEvent.type(screen.getByLabelText(/email/i), "ana@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "secret123");
    await userEvent.click(screen.getByRole("button", { name: /log in/i }));

    const formData: FormData = action.mock.calls[0][1];
    expect(formData.get("email")).toBe("ana@example.com");
    expect(formData.get("password")).toBe("secret123");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("links to the other mode", () => {
    render(<AuthForm mode="login" action={vi.fn()} />);
    expect(screen.getByRole("link", { name: /create an account/i })).toHaveAttribute("href", "/signup");
  });
});
