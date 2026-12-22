import { api } from "@better-context/backend/api";
import type { Id } from "@better-context/backend/dataModel";
import { useMutation } from "convex/react";
import { useState } from "react";
import { attempt, toasts } from "./act";
import { CannotRead, readFile } from "./read-file";

/** Reads a document in the browser and keeps its text in the Library. */
export function useAddFile() {
	const save = useMutation(api.sources.saveFile);
	const [reading, setReading] = useState(false);
	const add = async (file: File): Promise<Id<"sources"> | undefined> => {
		setReading(true);
		try {
			const text = await readFile(file);
			const saved = await attempt(
				"The file wasn’t added",
				save({ name: file.name, text }),
			);
			return saved?.sourceId;
		} catch (error) {
			if (!(error instanceof CannotRead)) console.error(error);
			toasts.add({
				variant: "error",
				title: "We couldn’t read this file",
				description:
					error instanceof CannotRead
						? error.message
						: "Try again, or paste its text instead.",
			});
			return undefined;
		} finally {
			setReading(false);
		}
	};
	return { add, reading };
}
