import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SendCampaignButton } from "./send-campaign-button";

describe("SendCampaignButton", () => {
  it("runs the action and shows the result summary", async () => {
    const action = vi.fn().mockResolvedValue({ ok: true, message: "Sent 2, failed 0, skipped 0." });
    render(<SendCampaignButton action={action} />);

    await userEvent.click(screen.getByRole("button", { name: /send/i }));

    expect(action).toHaveBeenCalledOnce();
    expect(await screen.findByRole("status")).toHaveTextContent("Sent 2");
  });
});
