import { fixesOf } from "@better-context/backend/lib/fixes";
import { checked } from "@better-context/backend/lib/views";
import { ExampleProvider } from "../lib/access";
import { MISQUOTE } from "../lib/example";
import { LOOKS } from "./claim-row";
import { Proof } from "./quote";
import { Rewrite } from "./rewrite";

const [fixed = MISQUOTE.text] = fixesOf(checked(MISQUOTE));
const quote = MISQUOTE.quotations[0]?.found?.quote;

/** One finding as the app shows it, for people who haven't seen one yet. */
export function Specimen() {
	const { label, icon, ink } = LOOKS.misquoted;
	return (
		<ExampleProvider value={true}>
			<div className="flex flex-col gap-5 text-left">
				<p className={`flex items-center gap-3 font-semibold ${ink}`}>
					<span className="text-xl leading-none">{icon}</span>
					{label}
				</p>
				<Rewrite from={MISQUOTE.text} to={fixed} />
				{quote && <Proof quote={quote} label="Where the quote is" lead />}
			</div>
		</ExampleProvider>
	);
}
