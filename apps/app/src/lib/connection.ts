import { useConvexConnectionState } from "convex/react";
import { useEffect, useState, useSyncExternalStore } from "react";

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

function watchNetwork(changed: () => void) {
	window.addEventListener("online", changed);
	window.addEventListener("offline", changed);
	return () => {
		window.removeEventListener("online", changed);
		window.removeEventListener("offline", changed);
	};
}

/**
 * The connection was there and has been gone long enough to matter. Convex can
 * take a minute to notice a network that went silent. The browser knows at once.
 */
export function useOffline(): boolean {
	const { isWebSocketConnected, hasEverConnected } = useConvexConnectionState();
	const noNetwork = useSyncExternalStore(
		watchNetwork,
		() => !navigator.onLine,
		() => false,
	);
	const lost = useLasting(hasEverConnected && !isWebSocketConnected, 2_500);
	return noNetwork || lost;
}

/** The app was opened but never got through. */
export function useNeverConnected(): boolean {
	const { hasEverConnected } = useConvexConnectionState();
	return useLasting(!hasEverConnected, 8_000);
}
