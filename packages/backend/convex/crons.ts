import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
	"re-read pages with quotes",
	{ hours: 1 },
	internal.recheck.sweep,
	{},
);
crons.interval("empty the trash", { hours: 24 }, internal.trash.empty, {});
crons.interval(
	"release held commissions",
	{ hours: 1 },
	internal.commissions.mature,
	{},
);
crons.daily("audit referral balances", { hourUTC: 3 }, internal.audit.run, {});
crons.monthly(
	"prepare referral payouts",
	{ day: 1, hourUTC: 5 },
	internal.payouts.prepareAll,
	{},
);

export default crons;
