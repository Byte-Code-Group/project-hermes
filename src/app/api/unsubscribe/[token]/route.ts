import { getServices } from "@/server/services";

// RFC 8058 one-click unsubscribe: mailbox providers POST to the List-Unsubscribe URL.
export async function POST(_request: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const result = await getServices().contacts.unsubscribe(token);
  return new Response(result.ok ? "Unsubscribed" : "Invalid unsubscribe link", {
    status: result.ok ? 200 : 400,
  });
}
