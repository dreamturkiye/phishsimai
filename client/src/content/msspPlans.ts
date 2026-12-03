// PS-RETAIL-01 (2026-11-30): MSSP / partner plan data — GATED. These are the partner-distribution
// plans ("manage N client organizations"), the shape PhishSim used before the 2026-11-30 retail
// pivot. They are NOT deleted — but they must NEVER appear on a public page. They render only AFTER
// sign-in, inside MspPortal (which gates on isAuthenticated). The public landing shows retail
// per-seat pricing only (client/src/content/homeCopy.tsx); the partner section there links to
// sign-in and carries no numbers.
//
// Prices/seat counts preserved from the pre-pivot public plans (Stripe is the source of truth for
// actual prices and seats — these are display copy for signed-in partners). perUser is DERIVED
// (price / seats), never asserted independently.
export interface MsspPlan {
  name: string;
  price: string;
  period: string;
  perUser: string;
  description: string;
  features: string[];
  highlight: boolean;
  badge?: string;
  contactSales: boolean;
}

export const MSSP_PLANS: MsspPlan[] = [
  {
    name: "Starter",
    price: "$149",
    period: "/mo",
    perUser: "$1.49/user",
    description: "Your first managed client, live this afternoon.",
    features: ["1 client organization", "100 users", "100 phishing simulations/mo", "Basic training modules", "Basic compliance reporting", "Email support"],
    highlight: false,
    contactSales: false,
  },
  {
    name: "Growth",
    price: "$449",
    period: "/mo",
    perUser: "$0.90/user",
    description: "Five clients, one dashboard, zero spreadsheets.",
    features: ["5 client organizations", "500 users", "500 phishing simulations/mo", "Standard training modules", "Full compliance reporting", "Risk scoring & analytics", "Multi-framework (NIST, ISO)"],
    highlight: true,
    badge: "Most Popular",
    contactSales: false,
  },
  {
    name: "Pro",
    price: "$1,499",
    period: "/mo",
    perUser: "$0.60/user",
    description: "Run 20 clients without adding headcount.",
    features: ["20 client organizations", "2,500 users", "Unlimited simulations", "Advanced training + risk scoring", "Compliance automation", "MSP multi-tenant dashboard", "Custom branding + API access", "Chat + email support"],
    highlight: false,
    contactSales: false,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    perUser: "Volume pricing",
    description: "Ten thousand seats, under your own brand.",
    features: ["Unlimited client organizations", "10,000 users", "All + custom training modules", "White-label compliance reporting", "Enterprise risk scoring", "Custom frameworks", "Dedicated account manager", "24/7 phone + chat support"],
    highlight: false,
    contactSales: true,
  },
];

/** Shown with the gated plans so the partner understands the per-seat economics. */
export const MSSP_PRICING_NOTE =
  "Flat monthly pricing per partner — never per seat, so your margin grows as your client list does. Every plan includes a 30-day free trial, no credit card, cancel anytime. Managing more than 20 client organizations? Contact sales for volume pricing.";
