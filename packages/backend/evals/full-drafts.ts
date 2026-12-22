/**
 * Whole drafts of the kinds people paste, written for this test. The companies,
 * people and numbers in them are invented and prove nothing: only whether each
 * claim is found is measured, not whether it is true.
 */
export type Draft = {
	id: string;
	body: string;
	/** Words from every line that needs a source. One line, one entry. */
	claims: string[];
	/** Words from lines that don't: opinions, advice, questions, plans. */
	others: string[];
	links?: { words: string; url: string }[];
};

const post = `Everyone says cold email is dead.

I don't buy it.

Last year Northwind sent 1.2 million cold emails and booked 9,400 meetings from them.

That's a reply rate most ads can only dream of.

Here's what changed:

→ Gmail started rejecting bulk mail without DMARC in February 2024
→ The average inbox now gets 121 business emails a day
→ Buyers read on their phones first

"The best cold email reads like it was written by a neighbour," says Priya Raman, who runs sales at Northwind.

So write shorter. Write like a person. And stop attaching decks.

What's the best cold email you ever got?`;

const article = `# Why your onboarding leaks users

Most teams obsess over sign-ups. I think that's backwards.

## The first ten minutes

According to [Halden's 2025 benchmark](https://halden.example.com/benchmark), 68% of new users never come back after the first day. The same report puts the median time to first value at 11 minutes.

Imagine opening a door and finding another door. That's what most onboarding feels like.

Tamsin Doyle, who led growth at Corvid, [wrote](https://corvid.example.com/blog/checklists) that "a checklist with three items is finished twice as often as one with seven." Corvid removed four steps in March 2025 and saw activation rise from 31% to 44%.

## What to do instead

Start with one job. Make it obvious. Celebrate when it's done.

Slack, for example, asks new teams to send one message before anything else. Dropbox gave away 500 MB for every friend you invited, and that programme grew sign-ups by 60%.

You might disagree, and that's fine.

## The bill for getting it wrong

Acquiring a customer costs five times as much as keeping one [1]. In the US, the average SaaS company spends $1.13 to win a dollar of new revenue [2].

We're going to rebuild our own onboarding next month and I'll share what happens.

## Sources

1. Marlow Institute https://marlow.example.org/retention
2. Pine Street Capital https://pinestreet.example.com/saas-2025`;

const newsletter = `Hey friends,

Happy Sunday. Coffee's on, dog's asleep, let's talk about remote work.

This week Ostrava told its 14,000 staff to be in the office four days a week from January. Its chief executive called it "a return to how great work happens in this company." I read the memo twice and I still don't know what problem it solves.

Because the evidence is messier than either side admits. A 2023 study of 1,600 Trip.com employees found that working from home two days a week cut resignations by a third. Their performance reviews didn't change. On the other hand, a study of an Indian IT firm found that fully remote staff worked longer hours and got less done.

Both can be true!

Meanwhile, office vacancy in San Francisco passed 34% this year, the highest since records began. Landlords are turning towers into flats: New York approved 44 conversions in 2024 alone.

My take? Give teams the choice, then hold them to the outcome. People who are treated like adults mostly behave like them.

Three links I loved:
- An essay on boredom
- A very long history of the stapler
- The best soup I made this year

One number to end on. Finland gave workers the right to adjust their daily hours by up to three hours in 1996, long before anyone had heard of Zoom.

See you next Sunday. Hit reply, I read everything.`;

const opinion = `I've changed my mind about personal brands.

For years I told founders to post every day. I was wrong, or at least I was lazy.

Posting every day makes you a content machine. It doesn't make you interesting.

Do the work first. Then talk about it. Then go back to work.

I'd rather read one honest post a month than thirty clever ones.

Agree?`;

export const drafts: readonly Draft[] = [
	{
		id: "post",
		body: post,
		claims: [
			"1.2 million cold emails",
			"without DMARC",
			"121 business emails",
			"reads like it was written by a neighbour",
		],
		others: [
			"I don't buy it",
			"stop attaching decks",
			"best cold email you ever got",
		],
	},
	{
		id: "article",
		body: article,
		claims: [
			"68% of new users",
			"11 minutes",
			"finished twice as often",
			"31% to 44%",
			"send one message before anything else",
			"500 MB",
			"five times as much",
			"$1.13",
		],
		others: [
			"I think that's backwards",
			"Imagine opening a door",
			"Celebrate when it's done",
			"You might disagree",
			"rebuild our own onboarding",
		],
		links: [
			{
				words: "68% of new users",
				url: "https://halden.example.com/benchmark",
			},
			{
				words: "finished twice as often",
				url: "https://corvid.example.com/blog/checklists",
			},
			{
				words: "five times as much",
				url: "https://marlow.example.org/retention",
			},
			{ words: "$1.13", url: "https://pinestreet.example.com/saas-2025" },
		],
	},
	{
		id: "newsletter",
		body: newsletter,
		claims: [
			"14,000 staff",
			"how great work happens",
			"cut resignations by a third",
			"performance reviews didn't change",
			"got less done",
			"34%",
			"44 conversions",
			"up to three hours in 1996",
		],
		others: [
			"dog's asleep",
			"Both can be true",
			"Give teams the choice",
			"history of the stapler",
			"best soup",
		],
	},
	{
		id: "opinion",
		body: opinion,
		claims: [],
		others: [
			"changed my mind",
			"Posting every day makes you",
			"Do the work first",
			"one honest post a month",
		],
	},
	{
		// Longer than one part, so the claims must survive the cuts between parts.
		id: "long",
		body: [article, newsletter, post, opinion].join("\n\n---\n\n"),
		claims: [
			"68% of new users",
			"11 minutes",
			"31% to 44%",
			"500 MB",
			"14,000 staff",
			"cut resignations by a third",
			"got less done",
			"44 conversions",
			"up to three hours in 1996",
			"1.2 million cold emails",
			"without DMARC",
			"121 business emails",
		],
		others: ["Both can be true", "Do the work first", "stop attaching decks"],
	},
];
