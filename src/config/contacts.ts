/**
 * XPay Expert — Contact configuration
 * Update these values to change contact info across the app.
 */
export const CONTACTS = {
  telegram: {
    channel: "@XPay_Expert",
    channelUrl: "https://t.me/XPay_Expert",
    manager: "@XPay_Manager",
    managerUrl: "https://t.me/XPay_Manager",
  },
  discord: {
    url: "https://discord.gg/UCf6zscQSw",
    label: "XPay Expert Community",
  },
  whatsapp: {
    number: "5562992887416",
    label: "+55 62 99288-7416",
    url: "https://wa.me/5562992887416",
  },
  email: {
    address: "contact@xpay.expert",
    url: "mailto:contact@xpay.expert",
  },
} as const;

export const SUPPORT_SERVICES = [
  {
    icon: "Zap",
    title: "Payments Infrastructure",
    description:
      "Connect your Store to checkout and payment APIs. Available methods and currencies depend on your provider and Store configuration.",
  },
  {
    icon: "Wallet",
    title: "Multi-Currency Wallets",
    description:
      "Review wallet balances, movements and settlements by currency in the dashboard.",
  },
  {
    icon: "ShieldCheck",
    title: "Risk & Compliance",
    description:
      "Get support with account verification, payment reviews and secure integration practices.",
  },
  {
    icon: "Code2",
    title: "Developer Platform",
    description:
      "Use the API documentation and webhook guides to build and test your integration.",
  },
  {
    icon: "Banknote",
    title: "Treasury & Settlements",
    description:
      "Review pending and available balances and check your settlement terms.",
  },
  {
    icon: "BarChart3",
    title: "Analytics & Insights",
    description:
      "Review payment activity and available reporting in your dashboard.",
  },
] as const;
