import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CampaignForm } from "./campaign-form";

describe("CampaignForm", () => {
  it("submits campaign content to the action", async () => {
    const action = vi.fn().mockResolvedValue(null);
    render(<CampaignForm action={action} />);

    await userEvent.type(screen.getByLabelText(/name/i), "Launch");
    await userEvent.type(screen.getByLabelText(/subject/i), "Hello");
    await userEvent.type(screen.getByLabelText(/html/i), "<p>Hi</p>");
    await userEvent.type(screen.getByLabelText(/plain text/i), "Hi");
    await userEvent.click(screen.getByRole("button", { name: /save draft/i }));

    const formData: FormData = action.mock.calls[0][1];
    expect(Object.fromEntries(formData)).toMatchObject({
      name: "Launch",
      subject: "Hello",
      html: "<p>Hi</p>",
      text: "Hi",
    });
  });

  it("documents the available merge tags", () => {
    render(<CampaignForm action={vi.fn()} />);
    expect(screen.getByText(/\{\{firstName\}\}/)).toBeInTheDocument();
    expect(screen.getByText(/\{\{unsubscribeUrl\}\}/)).toBeInTheDocument();
  });

  it("shows the error returned by the action", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, error: "Campaign name is required" });
    render(<CampaignForm action={action} />);

    await userEvent.click(screen.getByRole("button", { name: /save draft/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Campaign name is required");
  });
});
