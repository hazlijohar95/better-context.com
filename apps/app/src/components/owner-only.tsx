import { api } from "@better-context/backend/api";
import { useQuery } from "convex/react";
import type { ReactNode } from "react";
import { LoadingRows } from "./data-table";
import { NotHere } from "./not-here";
import { TopBar } from "./screen";

/** For whoever runs Better Context. The server checks again on every call. */
export function OwnerOnly({ children }: { children: ReactNode }) {
	const user = useQuery(api.users.current);
	if (user === undefined) return <Waiting />;
	return user?.owner ? children : <NotHere />;
}

export function Waiting() {
	return (
		<>
			<TopBar>{null}</TopBar>
			<LoadingRows label="Loading" />
		</>
	);
}
