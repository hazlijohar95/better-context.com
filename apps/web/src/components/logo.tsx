export function Wordmark({ className = "" }: { className?: string }) {
	return (
		<span
			className={`inline-flex items-center gap-1.5 align-middle font-semibold tracking-[-0.025em] whitespace-nowrap ${className}`}
		>
			<span
				aria-hidden="true"
				className="size-6 shrink-0 bg-current [mask:url('/favicon.svg?v=3')_center/contain_no-repeat]"
			/>
			better-context.com
		</span>
	);
}
