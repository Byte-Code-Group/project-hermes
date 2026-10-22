import { CampaignForm } from "@/components/campaign-form";
import { createCampaign } from "../actions";

export default function NewCampaignPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New campaign</h1>
      <CampaignForm action={createCampaign} />
    </div>
  );
}
