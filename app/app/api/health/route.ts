export function GET() {
  // Liveness only. Database readiness is deliberately checked separately.
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
