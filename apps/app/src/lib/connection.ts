import { useConvexConnectionState } from "convex/react";
import { useEffect, useState } from "react";

/** True once `now` has stayed true for a while, so a blip shows nothing. */
export function useLasting(now: boolean, ms: number): boolean {
	const [lasting, setLasting] = useState(false);
	useEffect(() => {
		if (!now) {
			setLasting(false);
			return;
		}
		const timer = setTimeout(() => setLasting(true), ms);
		return () => clearTimeout(timer);
	}, [now, ms]);
	return lasting;
}

/** The connection was there and has been gone long enough to matter. */
export function useOffline(): boolean {
	const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
	return useLasting(hasEverConnected && !isWebSocketConnected, 2_500);
}

/** The app was opened but never got through. */
export function useNeverConnected(): boolean {
	const { hasEverConnected } = useConvexConnectionState();
	return useLasting(!hasEverConnected, 8_000);
}
