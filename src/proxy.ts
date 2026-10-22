import { NextResponse, type NextRequest } from "next/server";
import { isAuthorized } from "@/server/auth/basic-auth";

// Single-admin protection for the dashboard. Public unsubscribe routes are excluded by the matcher.
export function proxy(request: NextRequest) {
  const user = process.env.ADMIN_USER;
  const password = process.env.ADMIN_PASSWORD;
  if (!user || !password) {
    return new NextResponse("Admin credentials are not configured", { status: 503 });
  }

  if (isAuthorized(request.headers.get("authorization"), { user, password })) {
    return NextResponse.next();
  }
  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Hermes", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/((?!unsubscribe|api/unsubscribe|_next/static|_next/image|favicon.ico).*)"],
};
