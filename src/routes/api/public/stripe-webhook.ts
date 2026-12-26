import { createFileRoute } from "@tanstack/react-router";

// Stripe sends payment events here. Only events signed with STRIPE_WEBHOOK_SECRET are accepted.
export const Route = createFileRoute("/api/public/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const s = await import("@/lib/payments/stripe.server");
        const { verifyStripeSignature, planChangeFromEvent } = await import("@/lib/payments/stripe");
        const env = s.stripeEnv();
        if (!env?.webhookSecret) return new Response("payments not configured", { status: 503 });
        const payload = await request.text();
        if (!(await verifyStripeSignature(payload, request.headers.get("stripe-signature"), env.webhookSecret)))
          return new Response("bad signature", { status: 400 });
        let event: { id: string; type: string; data: { object: Record<string, unknown> } };
        try {
          event = JSON.parse(payload);
        } catch {
          return new Response("bad json", { status: 400 });
        }
        const change = planChangeFromEvent(event);
        if (!change) return Response.json({ received: true, ignored: true });
        // A late or replayed event can't turn a plan back on once the subscription is no longer live.
        if (change.plan !== "free" && !(await s.subscriptionStillLive(change.subscriptionId)))
          return Response.json({ received: true, ignored: true });
        if (!(await s.firstTimeEvent(event.id, event.type))) return Response.json({ received: true, duplicate: true });
        try {
          await s.applyPlanChange(change);
        } catch (e) {
          console.error("[stripe] apply", e);
          await s.forgetEvent(event.id);
          // 500 so Stripe tries again later.
          return new Response("retry", { status: 500 });
        }
        return Response.json({ received: true });
      },
    },
  },
});
