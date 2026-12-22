import { Button } from "@cloudflare/kumo/components/button";
import { FilePlusIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { FILE_TYPES } from "../lib/read-file";

export function FileButton({
	children,
	onFile,
	loading,
	blocked,
	size,
}: {
	children: string;
	onFile: (file: File) => void;
	loading: boolean;
	/** Why it can't be used right now. */
	blocked: string | null;
	size?: "sm";
}) {
	const field = useRef<HTMLInputElement>(null);
	return (
		<>
			<input
				ref={field}
				type="file"
				hidden
				accept={FILE_TYPES}
				onChange={(event) => {
					const [file] = event.target.files ?? [];
					// The same file can be chosen again after a mistake.
					event.target.value = "";
					if (file) onFile(file);
				}}
			/>
			<Button
				icon={FilePlusIcon}
				loading={loading}
				disabled={blocked !== null}
				title={
					blocked ??
					"PDF, .txt or .md. The file stays on your computer; we keep its text"
				}
				onClick={() => field.current?.click()}
				{...(size ? { size } : {})}
			>
				{children}
			</Button>
		</>
	);
}
