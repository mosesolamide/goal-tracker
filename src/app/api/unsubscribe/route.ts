// One-click unsubscribe: Gmail and other inboxes send a POST here from their own button.
import { unsubscribe } from "@/lib/actions";

export async function POST(request: Request) {
  const result = await unsubscribe(new URL(request.url).searchParams.get("token") ?? "");
  return Response.json(result, { status: result.ok ? 200 : 400 });
}
