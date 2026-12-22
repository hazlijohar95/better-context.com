import { createFileRoute, Navigate } from "@tanstack/react-router";

/**
 * The price, for someone who hasn't subscribed. `PlanGate` shows it in place of
 * the app, so whoever gets this far has a subscription to look at instead.
 */
export const Route = createFileRoute("/subscribe")({
	component: () => <Navigate to="/settings" replace />,
});
