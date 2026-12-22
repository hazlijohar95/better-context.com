import { env } from "../_generated/server";

// Email goes out through Resend. Without a key nothing is sent and nothing waits
// to be sent, so a deployment works before email is set up.

const FROM = "Better Context <hello@better-context.com>";

export const emailWorks = () => Boolean(env.RESEND_API_KEY);

export type Email = {
	to: string;
	subject: string;
	/** Plain text: it is a note, not a newsletter. */
	text: string;
	/** Sending twice with one key delivers once. */
	key: string;
};

/** Throws when it wasn't accepted. */
export async function sendEmail({ key, ...email }: Email): Promise<void> {
	const response = await fetch("https://api.resend.com/emails", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${env.RESEND_API_KEY}`,
			"Content-Type": "application/json",
			"Idempotency-Key": key,
		},
		body: JSON.stringify({ from: env.EMAIL_FROM ?? FROM, ...email }),
	});
	if (!response.ok) {
		throw new Error(`Email wasn't accepted: ${response.status}`);
	}
}
