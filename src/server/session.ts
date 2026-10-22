import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getServices } from "./services";

/**
 * The signed-in user and their workspace; redirects to /login otherwise.
 * Every dashboard page and server action must go through this — the proxy only does an
 * optimistic cookie check.
 */
export const requireWorkspace = cache(async () => {
  // Read request data first so prerendering stops here, before services (and env) are touched.
  const requestHeaders = await headers();
  const { auth, workspaces } = getServices();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) redirect("/login");

  const workspace = await workspaces.ensureWorkspace(session.user);
  return { user: session.user, workspace };
});
