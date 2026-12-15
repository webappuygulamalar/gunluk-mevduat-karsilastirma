import { createClient } from "npm:@supabase/supabase-js@2";
// @ts-types="npm:@types/web-push@3.6.4"
import webPush from "npm:web-push@3.6.7";

type Batch = {
  device_id: number;
  lease_id: string;
  endpoint: string;
  p256dh: string;
  auth_key: string;
  issue_count: number;
};
type Outcome = "sent" | "retry" | "invalid";

export function pushServiceEndpoint(value: string): boolean {
  if (typeof value !== "string" || value.length > 2048 ||
    !/^https:\/\/(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.push\.apple\.com)\/[A-Za-z0-9._~/?%+&=:-]+$/.test(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password && !url.port && !url.hash;
}

export function dispatchOutcome(code: number): Outcome {
  if (code >= 200 && code < 300) return "sent";
  return code === 404 || code === 410 ? "invalid" : "retry";
}

async function dispatch(
  batch: Batch,
  vapidDetails: { subject: string; publicKey: string; privateKey: string },
): Promise<Outcome> {
  // Re-validate at egress and do not follow redirects. The notification never
  // contains private log details, rates, links supplied by the bank or keys.
  if (!pushServiceEndpoint(batch.endpoint) || !/^[A-Za-z0-9_-]{87}$/.test(batch.p256dh) ||
      !/^[A-Za-z0-9_-]{22}$/.test(batch.auth_key)) return "invalid";
  const data = { type: "unresolved-bank-rate-alerts", count: batch.issue_count };
  try {
    const request = webPush.generateRequestDetails({
      endpoint: batch.endpoint, keys: { p256dh: batch.p256dh, auth: batch.auth_key },
    }, JSON.stringify(data), { vapidDetails, TTL: 1800, urgency: "normal" });
    if (request.endpoint !== batch.endpoint || !request.body) return "invalid";
    const headers = new Headers();
    for (const [name, value] of Object.entries(request.headers)) {
      headers.set(name, Array.isArray(value) ? value.join(",") : String(value));
    }
    const result = await fetch(request.endpoint, {
      method: "POST", headers, body: new Uint8Array(request.body),
      redirect: "error", signal: AbortSignal.timeout(7000),
    });
    await result.body?.cancel().catch(() => {});
    return dispatchOutcome(result.status);
  } catch {
    return "retry";
  }
}

if (import.meta.main) {
  Deno.serve(async (req) => {
    const respond = (body: unknown, status = 200) => Response.json(body, { status });
    if (req.method !== "POST") return respond({ error: "method_not_allowed" }, 405);
    const cronSecret = Deno.env.get("CRON_SECRET");
    if (!cronSecret || req.headers.get("x-cron-secret") !== cronSecret) return respond({ error: "unauthorized" }, 401);
    const publicKey = Deno.env.get("RATE_PUSH_VAPID_PUBLIC_KEY");
    const privateKey = Deno.env.get("RATE_PUSH_VAPID_PRIVATE_KEY");
    if (!publicKey || !privateKey) return respond({ error: "push_not_configured" }, 503);

    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const claimed = await client.rpc("claim_rate_push_batch");
    if (claimed.error || !Array.isArray(claimed.data)) return respond({ error: "claim_failed" }, 503);
    const batches = claimed.data as Batch[];
    const stats = { devices: batches.length, sent: 0, retry: 0, invalid: 0, receipt_errors: 0 };
    for (let i = 0; i < batches.length; i += 12) {
      await Promise.all(batches.slice(i, i + 12).map(async (batch) => {
        const outcome = await dispatch(batch, {
          subject: "https://webappuygulamalar.github.io/gunluk-mevduat-karsilastirma/",
          publicKey, privateKey,
        });
        stats[outcome]++;
        const receipt = await client.rpc("finish_rate_push_batch", {
          p_device_id: batch.device_id, p_lease_id: batch.lease_id, p_outcome: outcome,
        });
        if (receipt.error) stats.receipt_errors++;
      }));
    }
    return respond(stats, stats.retry || stats.receipt_errors ? 503 : 200);
  });
}
