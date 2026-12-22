import { useHydrated } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { joinWaitlist } from "#/server/waitlist";

type Status = "idle" | "sending" | "joined" | "invalid" | "failed";

const PROBLEM: Partial<Record<Status, string>> = {
	invalid: "Check the email address and try again.",
	failed: "That didn’t go through. Try again in a minute.",
};

export function WaitlistForm({ id }: { id: string }) {
	const [status, setStatus] = useState<Status>("idle");
	// Until React takes over, a submit would be a native GET that puts the email
	// in the URL. A disabled submit button blocks clicks and the Enter key.
	const hydrated = useHydrated();
	const problem = PROBLEM[status];

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (status === "sending") return;
		const email = new FormData(event.currentTarget).get("email");
		setStatus("sending");
		try {
			const result = await joinWaitlist({
				data: { email: typeof email === "string" ? email : "" },
			});
			setStatus(result);
		} catch {
			setStatus("failed");
		}
	};

	if (status === "joined") {
		return (
			<p
				role="status"
				className="flex h-[52px] items-center gap-2 text-body font-semibold"
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 12 12"
					className="size-5 shrink-0 text-ok"
					fill="none"
				>
					<path
						d="M2.5 6.5l2.2 2.2L9.5 3.8"
						stroke="currentColor"
						strokeWidth="1.8"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
				You’re on the list. We’ll email you when it opens.
			</p>
		);
	}

	return (
		<form onSubmit={submit} noValidate className="w-full max-w-[420px]">
			<div className="flex h-[52px] items-center rounded-full bg-canvas-2 p-1 text-ink shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)] transition-shadow focus-within:shadow-[inset_0_0_0_2px_var(--color-cta)]">
				<label htmlFor={id} className="sr-only">
					Email address
				</label>
				<input
					id={id}
					name="email"
					type="email"
					autoComplete="email"
					inputMode="email"
					required
					maxLength={254}
					placeholder="Email address"
					aria-invalid={status === "invalid" || undefined}
					aria-describedby={problem ? `${id}-problem` : undefined}
					onChange={() => problem && setStatus("idle")}
					className="h-full min-w-0 flex-1 bg-transparent pl-5 text-body outline-none placeholder:text-ink-2"
				/>
				<button
					type="submit"
					disabled={!hydrated || status === "sending"}
					className={`pill pill-primary h-full shrink-0 ${status === "sending" ? "opacity-70" : ""}`}
				>
					{status === "sending" ? "Joining…" : "Join the waitlist"}
				</button>
			</div>
			<p
				id={`${id}-problem`}
				role="alert"
				className={`text-caption text-danger ${problem ? "mt-2" : ""}`}
			>
				{problem}
			</p>
		</form>
	);
}
