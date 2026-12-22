import { api } from "@better-context/backend/api";
import { parseCode } from "@better-context/backend/lib/commission";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useState } from "react";

// The link someone came through, kept in their browser until they subscribe. It
// has to outlive the trip to Google, and a week of thinking about it.

const KEY = "invite";
const KEEP_MS = 60 * 86_400_000;

function codeIn(pathname: string): string | null {
	const code = pathname.match(/^\/r\/([^/]+)\/?$/)?.[1];
	return code ? parseCode(code) : null;
}

/** The code in the address if there is one, otherwise the one kept earlier. */
export function currentInvite(): string | null {
	const here = codeIn(window.location.pathname);
	if (here) return here;
	try {
		const [code, at] = localStorage.getItem(KEY)?.split(" ") ?? [];
		if (!code || Date.now() - Number(at) > KEEP_MS) return null;
		return parseCode(code);
	} catch {
		return null;
	}
}

/** Keeps the code while someone looks around. The latest link wins. */
export function useRememberInvite(pathname: string) {
	useEffect(() => {
		const code = codeIn(pathname);
		if (!code) return;
		try {
			localStorage.setItem(KEY, `${code} ${Date.now()}`);
		} catch {
			// Storage is blocked. The link still works until they leave this page.
		}
	}, [pathname]);
}

export function forgetInvite() {
	try {
		localStorage.removeItem(KEY);
	} catch {
		// Nothing was kept.
	}
}

type Claim = FunctionReturnType<typeof api.referrals.claim> | "none" | "failed";

/**
 * Ties a new user to their link, before they see a price. Undefined while that
 * runs. If it fails they can still subscribe, and the next visit tries again.
 */
export function useClaimInvite(): Claim | undefined {
	const claim = useMutation(api.referrals.claim);
	const [result, setResult] = useState<Claim>();
	useEffect(() => {
		const code = currentInvite();
		if (!code) {
			setResult("none");
			return;
		}
		claim({ code }).then(setResult, (error: unknown) => {
			console.error("The invite wasn’t applied", error);
			setResult("failed");
		});
	}, [claim]);
	return result;
}
