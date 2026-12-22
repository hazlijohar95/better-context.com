// How a quote leaves the product. Every form carries its source, its date and
// any caveat, so none of them can be separated from the words.

export type SourceDate = {
	/** YYYY-MM-DD */
	value: string;
	kind: "published" | "effective";
	/** Where the date came from: the page's own data, its text, or the user. */
	from: "page" | "text" | "you";
};

export type Citable = {
	text: string;
	caveat?: string;
	date?: SourceDate;
	publisher: string;
	title?: string;
	url?: string;
	/** When we read the page, in ms. */
	retrievedAt: number;
	/** Text the user pasted, not matched to the live page. */
	pasted: boolean;
	/** From a document the user added. */
	file?: true;
};

const DAY = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	year: "numeric",
	timeZone: "UTC",
});

export function formatDay(value: string | number): string {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? String(value) : DAY.format(date);
}

export function formatDate(date: SourceDate): string {
	const day = formatDay(date.value);
	return date.kind === "effective" ? `Effective ${day}` : day;
}

export function when(quote: Citable): string {
	if (quote.date) return formatDate(quote.date);
	const how = quote.pasted ? "pasted" : quote.file ? "added" : "read";
	return `No date found, ${how} ${formatDay(quote.retrievedAt)}`;
}

export function citation(quote: Citable): string {
	const parts = [`${quote.publisher}. “${quote.text}” ${when(quote)}.`];
	if (quote.url) parts.push(quote.url);
	if (quote.pasted) parts.push("(Not matched to the live page.)");
	if (quote.file) parts.push("(From a file.)");
	if (quote.caveat) parts.push(`Caveat: ${quote.caveat}`);
	return parts.join(" ");
}

/** A Markdown sources file. */
export function sourcesFile(title: string, quotes: readonly Citable[]): string {
	const entries = quotes.map((quote, index) => {
		const name = quote.title ?? quote.publisher;
		return [
			`## ${index + 1}. ${name}`,
			"",
			...quote.text.split("\n").map((line) => `> ${line}`),
			"",
			`- Publisher: ${quote.publisher}`,
			`- Date: ${when(quote)}`,
			`- ${quote.pasted ? "Pasted" : quote.file ? "Added" : "Read"}: ${formatDay(quote.retrievedAt)}`,
			...(quote.url ? [`- Link: ${quote.url}`] : []),
			...(quote.pasted ? ["- Not matched to the live page"] : []),
			...(quote.file ? ["- From a file"] : []),
			...(quote.caveat ? [`- Caveat: ${quote.caveat}`] : []),
			"",
		].join("\n");
	});
	return [`# Sources: ${title}`, "", ...entries].join("\n");
}
