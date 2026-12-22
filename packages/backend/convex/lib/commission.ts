// What a referral pays. Pure, and shared with the app, so the page that explains
// the rates and the code that pays them can't disagree. All money is in cents.

/** The monthly price, in cents. Only for explaining; payments use what was paid. */
export const PRICE = 1_800;
/** What the friend pays for the first month. The Stripe coupon does the work. */
export const FIRST_MONTH = 900;

/** `through` is the last paid month the rate covers. Null has no end. */
export const TIERS = [
	{ rate: 30, through: 6 },
	{ rate: 15, through: 12 },
	{ rate: 5, through: null },
] as const;

/** Long enough for most refunds and disputes to arrive before we pay. */
export const HOLD_DAYS = 30;
/** Smaller balances wait for the next month. */
export const MIN_PAYOUT = 2_000;

/** The rate for a friend's nth paid month, counting from 1. */
export function rateFor(month: number): number {
	const tier = TIERS.find((t) => t.through === null || month <= t.through);
	return tier?.rate ?? 0;
}

/** Rounded down, so commissions never add up to more than their rate. */
export function commissionOn(paid: number, month: number): number {
	return Math.floor((paid * rateFor(month)) / 100);
}

/** What someone paid before tax. A balance or credit they used isn't a payment. */
export function paidBeforeTax(invoice: {
	paid: number;
	total: number;
	totalBeforeTax: number;
}): number {
	if (invoice.paid <= 0 || invoice.total <= 0) return 0;
	return Math.floor(
		(Math.min(invoice.paid, invoice.total) * invoice.totalBeforeTax) /
			invoice.total,
	);
}

/** What is left of a commission after a refund or a dispute. */
export function commissionLeft(payment: {
	commission: number;
	/** 0 to 1: how much of the payment went back. */
	refunded: number;
	disputed: boolean;
}): number {
	if (payment.disputed || payment.refunded >= 1) return 0;
	return Math.floor(payment.commission * (1 - Math.max(0, payment.refunded)));
}

/** What one friend brings in over their first `months` paid months. */
export function earnedOver(months: number): number {
	let sum = 0;
	for (let month = 1; month <= months; month++) {
		sum += commissionOn(month === 1 ? FIRST_MONTH : PRICE, month);
	}
	return sum;
}

const USD = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
});

/** A balance: always with cents, so a column lines up. */
export function formatMoney(cents: number): string {
	return USD.format(cents / 100);
}

/** A price in a sentence: "$9", not "$9.00". */
export function formatPrice(cents: number): string {
	return formatMoney(cents).replace(/\.00$/, "");
}

/** Letters that can't be mistaken for each other when read aloud or typed. */
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";

/** A readable, unguessable code: "aisha-k7m2q". */
export function newCode(name: string | undefined): string {
	const first = (name ?? "")
		.normalize("NFKD")
		.replace(/\p{M}/gu, "")
		.split(/\s+/)[0]
		?.toLowerCase()
		.replace(/[^a-z0-9]/g, "")
		.slice(0, 16);
	let tail = "";
	for (let i = 0; i < 5; i++) {
		tail += LETTERS[Math.floor(Math.random() * LETTERS.length)];
	}
	return first ? `${first}-${tail}` : tail;
}

/** The code as stored, or null if it can't be one. */
export function parseCode(raw: string): string | null {
	const code = raw.trim().toLowerCase();
	return /^[a-z0-9-]{5,40}$/.test(code) ? code : null;
}

/** Starts with a letter or digit, so a spreadsheet can't read it as a formula. */
const EMAIL = /^[a-z0-9][a-z0-9._%+'-]*@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

export function parseEmail(raw: string): string | null {
	const email = raw.trim().toLowerCase();
	return email.length <= 254 && EMAIL.test(email) ? email : null;
}
