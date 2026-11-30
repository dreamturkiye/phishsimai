/**
 * PS-STRIPE-LIFECYCLE-01 — keep an org's plan in step with its Stripe subscription after checkout.
 *
 * Before this module, `customer.subscription.deleted` read `subscription.metadata.org_id`, but no
 * checkout path ever put an org id on the SUBSCRIPTION (only on the checkout SESSION). The handler
 * therefore matched nothing: a customer who cancelled in the billing portal stopped paying but kept
 * their paid plan forever. `customer.subscription.updated` was not handled at all, so plan changes,
 * scheduled cancellations and failed renewals never reached the org either.
 *
 * Org resolution, in order:
 *   1. `subscription.metadata.org_id` — set by checkout from PS-STRIPE-LIFECYCLE-01 onward.
 *   2. the org whose stored `stripeSubscriptionId` equals this subscription's id — covers every
 *      subscription created before (1) existed.
 *   3. the org whose stored `stripeCustomerId` equals this subscription's customer — last resort.
 * A subscription that resolves to no org is not ours: the Stripe account is shared with other
 * products (Notya, ScrollFuel), whose subscription events also reach this endpoint. Those are
 * acknowledged and ignored, never errors.
 *
 * Stale-subscription guard: if the org already points at a DIFFERENT subscription, the event is
 * about an older one (e.g. the customer cancelled and re-subscribed) and must not touch the org.
 *
 * Status mapping (one place, used by both events):
 *   active, trialing            -> the plan of the subscription's price (planForPriceId)
 *   past_due                    -> keep the plan: Stripe is still retrying the card (dunning)
 *   unpaid, canceled, paused,
 *   incomplete_expired          -> free
 *   incomplete                  -> no change: the first payment has not completed yet
 *
 * Not covered here: magic-link checkouts from cold email have no org at all
 * (PS-CHECKOUT-PROVISION-01, docs/OPEN-COMMITMENTS.md), so their subscriptions resolve to no org.
 */

export type OrgPlan = "free" | "starter" | "growth" | "pro" | "unlimited" | "enterprise";

export interface SubscriptionLike {
  id: string;
  customer?: string | { id: string } | null;
  status?: string;
  metadata?: Record<string, string> | null;
  cancel_at_period_end?: boolean;
  cancel_at?: number | null;
  current_period_end?: number | null;
  items?: { data?: Array<{ price?: { id?: string } | null; current_period_end?: number | null }> };
}

export interface OrgRef {
  id: number;
  stripeSubscriptionId: string | null;
}

export interface OrgSubscriptionUpdate {
  plan: OrgPlan;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  stripePriceId?: string;
  planExpiresAt?: Date | null;
}

export interface LifecycleDeps {
  getOrgById(id: number): Promise<OrgRef | null>;
  getOrgByStripeSubscriptionId(subscriptionId: string): Promise<OrgRef | null>;
  getOrgByStripeCustomerId(customerId: string): Promise<OrgRef | null>;
  planForPriceId(priceId: string): Promise<OrgPlan | null>;
  updateOrg(orgId: number, data: OrgSubscriptionUpdate): Promise<void>;
  log?: (msg: string) => void;
}

export type LifecycleResult =
  | { action: "ignored"; reason: string }
  | { action: "updated"; orgId: number; plan: OrgPlan; via: "metadata" | "subscription" | "customer" }
  | { action: "unchanged"; orgId: number; reason: string }
  | { action: "error"; orgId: number; reason: string };

const FREE_STATUSES = new Set(["unpaid", "canceled", "paused", "incomplete_expired"]);
const PAID_STATUSES = new Set(["active", "trialing"]);

function customerId(sub: SubscriptionLike): string | null {
  const c = sub.customer;
  if (!c) return null;
  return typeof c === "string" ? c : c.id ?? null;
}

/** Period end moved from the subscription to its items in newer Stripe API versions; read both. */
function periodEnd(sub: SubscriptionLike): Date | null {
  const secs = sub.cancel_at ?? sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end ?? null;
  return secs ? new Date(secs * 1000) : null;
}

export async function resolveOrg(
  sub: SubscriptionLike,
  deps: LifecycleDeps,
): Promise<{ org: OrgRef; via: "metadata" | "subscription" | "customer" } | null> {
  const metaId = Number.parseInt(sub.metadata?.org_id ?? "", 10);
  if (Number.isFinite(metaId) && metaId > 0) {
    const org = await deps.getOrgById(metaId);
    if (org) return { org, via: "metadata" };
  }
  const bySub = await deps.getOrgByStripeSubscriptionId(sub.id);
  if (bySub) return { org: bySub, via: "subscription" };
  const cust = customerId(sub);
  if (cust) {
    const byCust = await deps.getOrgByStripeCustomerId(cust);
    if (byCust) return { org: byCust, via: "customer" };
  }
  return null;
}

/** Handle customer.subscription.deleted / customer.subscription.updated. */
export async function handleSubscriptionEvent(
  type: "customer.subscription.deleted" | "customer.subscription.updated",
  sub: SubscriptionLike,
  deps: LifecycleDeps,
): Promise<LifecycleResult> {
  const log = deps.log ?? ((m: string) => console.log(m));
  const found = await resolveOrg(sub, deps);
  if (!found) return { action: "ignored", reason: "no PhishSim org for this subscription (shared Stripe account)" };
  const { org, via } = found;

  if (org.stripeSubscriptionId && org.stripeSubscriptionId !== sub.id) {
    return { action: "unchanged", orgId: org.id, reason: `org is on subscription ${org.stripeSubscriptionId}, event is for older ${sub.id}` };
  }

  const status = type === "customer.subscription.deleted" ? "canceled" : (sub.status ?? "");

  if (FREE_STATUSES.has(status)) {
    await deps.updateOrg(org.id, { plan: "free", stripeSubscriptionId: "", planExpiresAt: new Date() });
    log(`[Webhook] org ${org.id} -> free (subscription ${sub.id} ${status}, matched via ${via})`);
    return { action: "updated", orgId: org.id, plan: "free", via };
  }

  if (status === "past_due") {
    log(`[Webhook] org ${org.id} subscription ${sub.id} past_due — plan kept while Stripe retries payment`);
    return { action: "unchanged", orgId: org.id, reason: "past_due: Stripe is still retrying payment" };
  }

  if (!PAID_STATUSES.has(status)) {
    return { action: "unchanged", orgId: org.id, reason: `status ${status || "(missing)"} does not change the plan` };
  }

  const priceId = sub.items?.data?.[0]?.price?.id ?? "";
  const plan = priceId ? await deps.planForPriceId(priceId) : null;
  if (!plan) {
    // FAIL LOUD, NEVER GUESS (same rule as checkout.session.completed): the caller returns non-2xx
    // so Stripe retries after the price/product is fixed.
    return { action: "error", orgId: org.id, reason: `price "${priceId}" does not resolve to a PhishSim plan` };
  }

  const update: OrgSubscriptionUpdate = {
    plan,
    stripeSubscriptionId: sub.id,
    stripePriceId: priceId,
    // A scheduled cancellation keeps access until the period ends; the deleted event then reverts it.
    planExpiresAt: sub.cancel_at_period_end || sub.cancel_at ? periodEnd(sub) : null,
  };
  const cust = customerId(sub);
  if (cust) update.stripeCustomerId = cust;
  await deps.updateOrg(org.id, update);
  log(`[Webhook] org ${org.id} -> ${plan} (subscription ${sub.id} ${status}${update.planExpiresAt ? `, ends ${update.planExpiresAt.toISOString()}` : ""}, matched via ${via})`);
  return { action: "updated", orgId: org.id, plan, via };
}
