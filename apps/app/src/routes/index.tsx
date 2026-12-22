import { api } from "@better-context/backend/api";
import { Badge } from "@cloudflare/kumo/components/badge";
import { Surface } from "@cloudflare/kumo/components/surface";
import { Text } from "@cloudflare/kumo/components/text";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "convex/react";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	const ping = useQuery(api.health.ping);

	return (
		<main className="mx-auto max-w-2xl p-8">
			<Surface className="flex items-center justify-between rounded-lg p-6">
				<div>
					<Text variant="heading">Better Context</Text>
					<Text variant="secondary">App workspace</Text>
				</div>
				{ping?.ok ? (
					<Badge variant="success">Convex connected</Badge>
				) : (
					<Badge variant="neutral">Connecting to Convex…</Badge>
				)}
			</Surface>
		</main>
	);
}
