import { when } from "@better-context/backend/lib/cite";
import { ArrowUpRightIcon, CheckIcon } from "@phosphor-icons/react";
import { MISQUOTE } from "../lib/example";
import { compare } from "../lib/words";
import { LOOKS } from "./claim-row";
import { Marked } from "./rewrite";

const [quotation] = MISQUOTE.quotations;

/**
 * One finding for people who haven't seen one yet: the draft on top, the
 * page's words under them, and only the difference marked.
 */
export function Specimen() {
	if (!quotation?.found) return null;
	const { label, icon, ink } = LOOKS.misquoted;
	const { said, found } = quotation;
	const { cite } = found.quote;
	const marks = compare(said, cite.text);
	return (
		<div className="rounded-[28px] bg-kumo-base/75 p-2 text-left shadow-2xl shadow-navy/20 ring ring-kumo-base/80 backdrop-blur-2xl backdrop-saturate-150">
			<div className="flex flex-col gap-2 px-5 pt-5 pb-6 sm:px-6">
				<div className="flex flex-wrap items-center justify-between gap-x-3">
					<p className={`flex items-center gap-1.5 font-semibold ${ink}`}>
						{icon}
						{label}
					</p>
					<p className="text-sm text-ink/75">Example draft</p>
				</div>
				<p className="text-lg leading-snug text-pretty text-ink/75">
					“{marks ? <Marked pieces={marks.from} as="del" /> : said}”
				</p>
			</div>
			{/* 20px inside 28px with 8px between, so the corners run parallel. */}
			<figure className="flex flex-col gap-3 rounded-[20px] bg-kumo-base px-5 py-6 sm:px-6">
				<p className="flex items-center gap-1.5 font-semibold text-kumo-success">
					<CheckIcon weight="bold" />
					The page says
				</p>
				<blockquote className="specimen-found text-3xl leading-[1.15] font-semibold tracking-tight text-pretty">
					“{marks ? <Marked pieces={marks.to} as="ins" /> : cite.text}”
				</blockquote>
				<figcaption className="flex flex-wrap items-center gap-x-2 pt-1 text-sm text-kumo-subtle">
					<a
						href={cite.url}
						target="_blank"
						rel="noreferrer"
						className="inline-flex items-center gap-1 text-kumo-link hover:underline"
					>
						{cite.publisher}
						<ArrowUpRightIcon weight="bold" className="size-3" />
					</a>
					<span>{when(cite)}</span>
				</figcaption>
			</figure>
		</div>
	);
}
