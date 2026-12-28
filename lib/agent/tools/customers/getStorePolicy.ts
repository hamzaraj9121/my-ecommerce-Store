import { tool } from "ai";
import { z } from "zod";
import {
  RETURN_POLICY_SECTIONS,
  STORE_CONTACT,
  STORE_POLICY_SECTIONS,
} from "@/lib/store/policies";

const policyTopics = [
  "return",
  "exchange",
  "shipping",
  "cancellation",
  "payment",
  "contact",
] as const;

type PolicyTopic = (typeof policyTopics)[number];
const policyAspects = [
  "overview",
  "eligibility",
  "request",
  "refunds",
  "return-shipping",
  "original-delivery-charges",
] as const;

type PolicyAspect = (typeof policyAspects)[number];

function getPolicySections(topic: PolicyTopic, aspect: PolicyAspect) {
  switch (topic) {
    case "return":
    case "exchange":
      if (aspect === "eligibility") {
        return RETURN_POLICY_SECTIONS.slice(0, 2);
      }
      if (aspect === "request") {
        return [RETURN_POLICY_SECTIONS[0], RETURN_POLICY_SECTIONS[2]];
      }
      if (aspect === "refunds") {
        return [RETURN_POLICY_SECTIONS[3]];
      }
      if (aspect === "return-shipping") {
        return [
          {
            ...RETURN_POLICY_SECTIONS[4],
            items: RETURN_POLICY_SECTIONS[4].items.slice(0, 2),
          },
        ];
      }
      if (aspect === "original-delivery-charges") {
        return [
          {
            ...RETURN_POLICY_SECTIONS[4],
            items: RETURN_POLICY_SECTIONS[4].items.slice(2),
          },
        ];
      }
      return RETURN_POLICY_SECTIONS;
    case "shipping":
      return [STORE_POLICY_SECTIONS[0]];
    case "payment":
      return [STORE_POLICY_SECTIONS[1]];
    case "cancellation":
      return [STORE_POLICY_SECTIONS[2]];
    case "contact":
      return [];
  }
}

export const getStorePolicy = tool({
  description:
    "Retrieve confirmed CLOTHIX policy details. Call for return, exchange, shipping, cancellation, payment, or contact questions. For return/exchange questions, select the relevant aspect; use request for how to submit an item issue and return-shipping only when asked who pays return shipping. For questions spanning multiple topics, call once for each topic.",
  inputSchema: z.object({
    topic: z.enum(policyTopics),
    aspect: z.enum(policyAspects).default("overview"),
  }),
  execute: async ({ topic, aspect }) => ({
    topic,
    aspect,
    sections: getPolicySections(topic, aspect),
    contact: STORE_CONTACT,
    policyLink:
      topic === "return" || topic === "exchange"
        ? "[Return and exchange policy](/return-policy)"
        : topic === "contact"
          ? "[Store contact policy](/store-policy#contact)"
          : "[Store policy](/store-policy)",
  }),
});
