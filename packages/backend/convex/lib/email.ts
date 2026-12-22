import { env } from "../_generated/server";

// Email goes out through Cloudflare Email Service. Without a token nothing is
// sent and nothing waits to be sent, so a deployment works before email is set up.

const FROM = { address: "hello@better-context.com", name: "Better Context" };

/** Cloudflare's code for someone whose address bounced or who reported us. */
const SUPPRESSED = 10205;

export const emailWorks = () =>
	Boolean(env.CLOUDFLARE_EMAIL_TOKEN && env.CLOUDFLARE_ACCOUNT_ID);

export type Email = {
	to: string;
	subject: string;
	/** Plain text: it is a note, not a newsletter. */
	text: string;
};

/**
 * Throws when it wasn't accepted, so the caller can try again later. Someone
 * who can't be emailed at all is not an error: trying again wouldn't help.
 */
export async function sendEmail(email: Email): Promise<void> {
	const response = await fetch(
		`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/email/sending/send`,
		{
			method: "POST",
			headers: {
				Authorization: `Bearer ${env.CLOUDFLARE_EMAIL_TOKEN}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ from: FROM, ...email }),
		},
	);
	if (response.ok) return;
	const code = errorCode(await response.json().catch(() => null));
	if (code === SUPPRESSED) return;
	throw new Error(
		`Email wasn't accepted: ${response.status}${code ? ` (${code})` : ""}`,
	);
}

function errorCode(body: unknown): number | null {
	if (typeof body !== "object" || body === null || !("errors" in body)) {
		return null;
	}
	const first: unknown = Array.isArray(body.errors) ? body.errors[0] : null;
	return typeof first === "object" &&
		first !== null &&
		"code" in first &&
		typeof first.code === "number"
		? first.code
		: null;
}
