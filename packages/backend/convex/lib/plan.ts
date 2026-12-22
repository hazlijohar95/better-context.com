import { formatPrice, PRICE as MONTHLY } from "./commission";

// What people are told they pay and get. Everything that says it reads it here,
// and the claim limit is enforced from the same number. Stripe holds the amount
// that is charged: change it and `PRICE` in commission.ts together.
export const PRICE = `${formatPrice(MONTHLY)} a month`;
export const CLAIMS = 100;
export const CLAIM_DAYS = 30;
/** What a subscription covers in Labs, every `CLAIM_DAYS`. $2 buys 1,000. */
export const LAB_CREDITS = 100;
/** How long an answer stays in someone's history in Labs. */
export const LAB_DAYS = 30;
/** What the one check before paying covers. No card is asked for. */
export const FREE_CLAIMS = 15;
/** New claims one press of the button covers. The rest wait for the next. */
export const CLAIMS_AT_ONCE = 40;
