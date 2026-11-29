/** Shared by server and client. */

/** Wallet top-up limits in naira. */
export const FUNDING_LIMITS = { min: 500, max: 500_000 } as const;

/** Quick-pick top-up amounts in naira. */
export const FUNDING_PRESETS = [1_000, 2_000, 5_000, 10_000] as const;

/** Contact form topics. */
export const CONTACT_TOPICS = ["General question", "Payment or wallet", "Report misuse", "Report a scam", "Account"] as const;
