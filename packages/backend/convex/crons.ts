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

export default crons;
