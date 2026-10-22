import { toNextJsHandler } from "better-auth/next-js";
import { getServices } from "@/server/services";

export function GET(request: Request) {
  return toNextJsHandler(getServices().auth).GET(request);
}

export function POST(request: Request) {
  return toNextJsHandler(getServices().auth).POST(request);
}
