export type PlanCode = "free" | "starter" | "pro" | "business";

export interface PlanDefinition {
  code: PlanCode;
  name: string;
  priceInrPaise: number;
  maxMonitors: number;
  minIntervalSeconds: number;
  historyDays: number;
  maxMembers: number;
  features: {
    webhooks: boolean;
    statusPages: boolean;
    apiAssertions: boolean;
    multiProject: boolean;
  };
}

export const PLANS: Record<PlanCode, PlanDefinition> = {
  free: {
    code: "free",
    name: "Free",
    priceInrPaise: 0,
    maxMonitors: 5,
    minIntervalSeconds: 300,
    historyDays: 7,
    maxMembers: 1,
    features: {
      webhooks: false,
      statusPages: false,
      apiAssertions: false,
      multiProject: false,
    },
  },
  starter: {
    code: "starter",
    name: "Starter",
    priceInrPaise: 49900,
    maxMonitors: 25,
    minIntervalSeconds: 60,
    historyDays: 30,
    maxMembers: 1,
    features: {
      webhooks: false,
      statusPages: false,
      apiAssertions: false,
      multiProject: false,
    },
  },
  pro: {
    code: "pro",
    name: "Pro",
    priceInrPaise: 149900,
    maxMonitors: 100,
    minIntervalSeconds: 60,
    historyDays: 90,
    maxMembers: 5,
    features: {
      webhooks: true,
      statusPages: true,
      apiAssertions: true,
      multiProject: true,
    },
  },
  business: {
    code: "business",
    name: "Business",
    priceInrPaise: 399900,
    maxMonitors: 500,
    minIntervalSeconds: 60,
    historyDays: 365,
    maxMembers: 15,
    features: {
      webhooks: true,
      statusPages: true,
      apiAssertions: true,
      multiProject: true,
    },
  },
};
