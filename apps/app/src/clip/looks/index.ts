import type { LookName } from "@better-context/backend/lib/clip";
import type { Look } from "../look";
import { broadcast } from "./broadcast";
import { editorial } from "./editorial";
import { minimal } from "./minimal";
import { poster } from "./poster";
import { terminal } from "./terminal";

export const LOOKS: Record<LookName, Look> = {
	editorial,
	poster,
	broadcast,
	minimal,
	terminal,
};
