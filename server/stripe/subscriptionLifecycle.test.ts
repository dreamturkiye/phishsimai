import { describe, expect, it } from "vitest";
import { handleSubscriptionEvent, type LifecycleDeps, type OrgRef, type OrgSubscriptionUpdate, type SubscriptionLike } from "./subscriptionLifecycle";

const PRICES: Record<string, "starter" | "growth" | "pro" | "enterprise"> = {
  price_starter: "starter",
  price_growth: "growth",
  price_pro: "pro",
};

function deps(orgs: Array<OrgRef & { customer?: string }>) {
  const updates: Array<{ orgId: number; data: OrgSubscriptionUpdate }> = [];
  const d: LifecycleDeps = {
    getOrgById: async (id) => orgs.find((o) => o.id === id) ?? null,
    getOrgByStripeSubscriptionId: async (sid) => orgs.find((o) => o.stripeSubscriptionId === sid) ?? null,
    getOrgByStripeCustomerId: async (cid) => orgs.find((o) => o.customer === cid) ?? null,
    planForPriceId: async (pid) => PRICES[pid] ?? null,
    updateOrg: async (orgId, data) => { updates.push({ orgId, data }); },
    log: () => {},
  };
  return { d, updates };
}

const sub = (over: Partial<SubscriptionLike> = {}): SubscriptionLike => ({
  id: "sub_1",
  customer: "cus_1",
  status: "active",
  metadata: {},
  items: { data: [{ price: { id: "price_growth" }, current_period_end: 1_800_000_000 }] },
  ...over,
});

describe("customer.subscription.deleted", () => {
  it("reverts the org to free when metadata carries org_id", async () => {
    const { d, updates } = deps([{ id: 7, stripeSubscriptionId: "sub_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.deleted", sub({ metadata: { org_id: "7" }, status: "canceled" }), d);
    expect(r).toMatchObject({ action: "updated", orgId: 7, plan: "free", via: "metadata" });
    expect(updates[0].data).toMatchObject({ plan: "free", stripeSubscriptionId: "" });
  });

  it("falls back to the stored subscription id when metadata has no org_id (pre-fix subscribers)", async () => {
    const { d, updates } = deps([{ id: 3, stripeSubscriptionId: "sub_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.deleted", sub({ metadata: {} }), d);
    expect(r).toMatchObject({ action: "updated", orgId: 3, plan: "free", via: "subscription" });
    expect(updates).toHaveLength(1);
  });

  it("falls back to the customer id as a last resort", async () => {
    const { d } = deps([{ id: 4, stripeSubscriptionId: null, customer: "cus_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.deleted", sub({ metadata: null }), d);
    expect(r).toMatchObject({ action: "updated", orgId: 4, via: "customer" });
  });

  it("ignores a subscription that belongs to no PhishSim org (shared Stripe account)", async () => {
    const { d, updates } = deps([{ id: 9, stripeSubscriptionId: "sub_other", customer: "cus_other" }]);
    const r = await handleSubscriptionEvent("customer.subscription.deleted", sub(), d);
    expect(r.action).toBe("ignored");
    expect(updates).toHaveLength(0);
  });

  it("does not downgrade an org that has since moved to a newer subscription", async () => {
    const { d, updates } = deps([{ id: 5, stripeSubscriptionId: "sub_new", customer: "cus_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.deleted", sub({ id: "sub_old", metadata: { org_id: "5" } }), d);
    expect(r.action).toBe("unchanged");
    expect(updates).toHaveLength(0);
  });
});

describe("customer.subscription.updated", () => {
  it("applies a plan change from the subscription's price", async () => {
    const { d, updates } = deps([{ id: 7, stripeSubscriptionId: "sub_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.updated", sub({ items: { data: [{ price: { id: "price_pro" } }] } }), d);
    expect(r).toMatchObject({ action: "updated", plan: "pro", via: "subscription" });
    expect(updates[0].data).toMatchObject({ plan: "pro", stripePriceId: "price_pro", stripeSubscriptionId: "sub_1", planExpiresAt: null });
  });

  it("keeps access but records the end date when cancel_at_period_end is set", async () => {
    const { d, updates } = deps([{ id: 7, stripeSubscriptionId: "sub_1" }]);
    await handleSubscriptionEvent("customer.subscription.updated", sub({ cancel_at_period_end: true }), d);
    expect(updates[0].data.plan).toBe("growth");
    expect(updates[0].data.planExpiresAt).toEqual(new Date(1_800_000_000 * 1000));
  });

  it("keeps the plan while past_due (Stripe is retrying payment)", async () => {
    const { d, updates } = deps([{ id: 7, stripeSubscriptionId: "sub_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.updated", sub({ status: "past_due" }), d);
    expect(r.action).toBe("unchanged");
    expect(updates).toHaveLength(0);
  });

  it("reverts to free once the subscription is unpaid", async () => {
    const { d, updates } = deps([{ id: 7, stripeSubscriptionId: "sub_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.updated", sub({ status: "unpaid" }), d);
    expect(r).toMatchObject({ action: "updated", plan: "free" });
    expect(updates[0].data.plan).toBe("free");
  });

  it("returns an error (Stripe retries) for a price that is not a PhishSim plan, and writes nothing", async () => {
    const { d, updates } = deps([{ id: 7, stripeSubscriptionId: "sub_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.updated", sub({ items: { data: [{ price: { id: "price_unknown" } }] } }), d);
    expect(r.action).toBe("error");
    expect(updates).toHaveLength(0);
  });

  it("uses the metadata-missing fallback for an update too", async () => {
    const { d } = deps([{ id: 11, stripeSubscriptionId: "sub_1" }]);
    const r = await handleSubscriptionEvent("customer.subscription.updated", sub({ metadata: undefined }), d);
    expect(r).toMatchObject({ action: "updated", orgId: 11, via: "subscription" });
  });
});
