// Price alerts: GET (cron, token) checks active alerts and sends Telegram; POST adds; DELETE cancels.
import { addAlert, cancelAlert, checkAlerts } from "@/lib/alerts";
export const runtime = "nodejs";
export const preferredRegion = "fra1";
export const maxDuration = 30;

export async function GET(req: Request) {
  if (req.headers.get("x-scan-token") !== process.env.SCAN_TOKEN) return new Response("unauthorized", { status: 401 });
  if (new URL(req.url).searchParams.get("test") === "1") {
    const { telegram } = await import("@/lib/alerts");
    return Response.json({ sent: await telegram("✅ HRVT Trading összekötve: innentől ide jönnek az ár-riasztások.") });
  }
  try { return Response.json(await checkAlerts()); }
  catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 500 }); }
}

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as { symbol?: string; price?: number; note?: string };
    return Response.json(await addAlert(String(b.symbol), Number(b.price), String(b.note ?? "").slice(0, 200)));
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 400 }); }
}

export async function DELETE(req: Request) {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!id) return new Response("bad request", { status: 400 });
  try { await cancelAlert(id); return Response.json({ ok: true }); }
  catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 400 }); }
}
