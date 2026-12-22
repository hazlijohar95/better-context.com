import { useEffect } from "react";

/** Names the browser tab after what is open. */
export function PageTitle({ children }: { children: string }) {
	useEffect(() => {
		document.title = `${children} · Better Context`;
		return () => {
			document.title = "Better Context";
		};
	}, [children]);
	return null;
}
