import { scanRepoKit } from "@/lib/shipos/repo-kit.mjs";

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  if (typeof payload?.repo !== "string" || payload.repo.length > 180) {
    return Response.json({ error: "Enter a public GitHub repository." }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new TransformStream<Uint8Array>();
  const writer = stream.writable.getWriter();
  const send = (event: object) => writer.write(encoder.encode(JSON.stringify(event) + "\n"));
  void (async () => {
    try {
      const result = await scanRepoKit(payload.repo, (stage) => { void send({ stage }).catch(() => {}); }, fetch, process.env.GITHUB_TOKEN);
      await send({ result });
    } catch (error) {
      await send({ error: error instanceof Error ? error.message : "Repository scan failed." }).catch(() => {});
    } finally {
      await writer.close().catch(() => {});
    }
  })();
  return new Response(stream.readable, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
