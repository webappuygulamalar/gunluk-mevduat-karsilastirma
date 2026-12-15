import { assert, assertEquals } from "jsr:@std/assert@1";
import { dispatchOutcome, pushServiceEndpoint } from "./index.ts";

Deno.test("Only HTTPS endpoints from the supported phone browser push services are permitted", () => {
  for (const url of [
    "https://fcm.googleapis.com/fcm/send/example",
    "https://updates.push.services.mozilla.com/wpush/v2/example",
    "https://web.push.apple.com/example",
  ]) assert(pushServiceEndpoint(url));
  for (const url of [
    "http://web.push.apple.com/example", "https://web.push.apple.com.example.org/example",
    "https://fcm.googleapis.com@127.0.0.1/send", "https://fcm.googleapis.com:443/send",
    "https://fcm.googleapis.com/send#other", "https://127.0.0.1/send",
  ]) assert(!pushServiceEndpoint(url));
});

Deno.test("Drop only expired or deleted subscriptions; keep transient outcomes retryable", () => {
  assertEquals(dispatchOutcome(201), "sent");
  assertEquals(dispatchOutcome(404), "invalid");
  assertEquals(dispatchOutcome(410), "invalid");
  assertEquals(dispatchOutcome(403), "retry");
  assertEquals(dispatchOutcome(429), "retry");
  assertEquals(dispatchOutcome(503), "retry");
});
