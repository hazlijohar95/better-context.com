import { formatPrice, PRICE as MONTHLY } from "./commission";

// What people are told they pay and get. Everything that says it reads it here,
// and the claim limit is enforced from the same number. Stripe holds the amount
// that is charged: change it and `PRICE` in commission.ts together.
export const PRICE = `${formatPrice(MONTHLY)} a month`;
export const CLAIMS = 100;
export const CLAIM_DAYS = 30;
