import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CampaignForm } from "./campaign-form";

const senders = [
  { id: "s1", label: '"Acme News" <news@acme.com>' },
  { id: "s2", label: '"Acme Deals" <deals@acme.com>' },
];

describe("CampaignForm", () => {
  it("submits campaign content to the action", async () => {
    const action = vi.fn().mockResolvedValue(null);
    render(<CampaignForm action={action} senders={senders} />);

    await userEvent.selectOptions(screen.getByLabelText(/from/i), "s2");
    await userEvent.type(screen.getByLabelText(/^name/i), "Launch");
    await userEvent.type(screen.getByLabelText(/subject/i), "Hello");
    await userEvent.type(screen.getByLabelText(/html/i), "<p>Hi</p>");
    await userEvent.type(screen.getByLabelText(/plain text/i), "Hi");
    await userEvent.click(screen.getByRole("button", { name: /save draft/i }));

    const formData: FormData = action.mock.calls[0][1];
    expect(Object.fromEntries(formData)).toMatchObject({
      senderId: "s2",
      name: "Launch",
      subject: "Hello",
      html: "<p>Hi</p>",
      text: "Hi",
    });
  });

  it("documents the available merge tags", () => {
    render(<CampaignForm action={vi.fn()} senders={senders} />);
    expect(screen.getByText(/\{\{firstName\}\}/)).toBeInTheDocument();
    expect(screen.getByText(/\{\{unsubscribeUrl\}\}/)).toBeInTheDocument();
  });

  it("shows the error returned by the action", async () => {
    const action = vi.fn().mockResolvedValue({ ok: false, error: "Campaign name is required" });
    render(<CampaignForm action={action} senders={senders} />);

    await userEvent.click(screen.getByRole("button", { name: /save draft/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Campaign name is required");
  });
});
