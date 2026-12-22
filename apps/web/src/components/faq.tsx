import { faq } from "#/content/faq";
import { CONTACT_EMAIL } from "#/content/site";
import { Reveal } from "./reveal";

/** Native <details>, so answers open without JavaScript and find-in-page works. */
export function Faq() {
	return (
		<section id="faq" className="scroll-mt-11">
			<Reveal className="mx-auto max-w-[980px] px-6 pt-20 md:pt-28">
				<h2 className="text-tile font-semibold md:text-section">
					Questions. <span className="text-ink-2">Answered.</span>
				</h2>
				<div className="mt-10 border-t border-hairline">
					{faq.map((item) => (
						<details
							key={item.question}
							className="group border-b border-hairline"
						>
							<summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-intro font-semibold [&::-webkit-details-marker]:hidden">
								{item.question}
								<svg
									aria-hidden="true"
									viewBox="0 0 16 16"
									className="size-4 shrink-0 text-ink-2 transition-transform duration-300 ease-apple group-open:rotate-180"
									fill="none"
									stroke="currentColor"
									strokeWidth="1.6"
									strokeLinecap="round"
									strokeLinejoin="round"
								>
									<path d="m3 5.5 5 5 5-5" />
								</svg>
							</summary>
							<p className="max-w-[62ch] pb-6 text-body text-ink-2">
								{item.answer}
							</p>
						</details>
					))}
				</div>
				<p className="mt-6 text-body text-ink-2">
					Something else?{" "}
					<a
						href={`mailto:${CONTACT_EMAIL}`}
						className="text-(--color-link) underline underline-offset-2"
					>
						{CONTACT_EMAIL}
					</a>
				</p>
			</Reveal>
		</section>
	);
}
