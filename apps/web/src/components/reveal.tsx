import {
	type CSSProperties,
	type ElementType,
	type ReactNode,
	useEffect,
	useRef,
	useState,
} from "react";

type RevealProps = {
	as?: ElementType;
	className?: string;
	delay?: number;
	/** Animate opacity and position. Off for wrappers that only trigger markers. */
	fade?: boolean;
	children: ReactNode;
};

/**
 * Adds `is-in` once the element scrolls into view. Server-rendered content is
 * visible without JavaScript: the hidden state is only applied after hydration.
 */
export function Reveal({
	as: Tag = "div",
	className = "",
	delay = 0,
	fade = true,
	children,
}: RevealProps) {
	const ref = useRef<HTMLElement>(null);
	const [armed, setArmed] = useState(false);
	const [inView, setInView] = useState(false);

	useEffect(() => {
		const node = ref.current;
		if (!node) return;
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			setInView(true);
			return;
		}
		setArmed(true);
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) {
					setInView(true);
					observer.disconnect();
				}
			},
			{ rootMargin: "0px 0px -12% 0px", threshold: 0.15 },
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, []);

	const classes = [
		className,
		fade && armed ? "reveal" : "",
		inView ? "is-in" : "",
	]
		.filter(Boolean)
		.join(" ");

	const style = delay
		? ({ "--reveal-delay": `${delay}ms` } as CSSProperties)
		: undefined;

	return (
		<Tag
			ref={ref}
			className={classes || undefined}
			style={style}
			data-armed={armed ? "" : undefined}
		>
			{children}
		</Tag>
	);
}
