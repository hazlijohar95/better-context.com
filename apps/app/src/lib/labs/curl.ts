import { split } from "@better-context/backend/lib/labs/request";
import type {
	Endpoint,
	JsonObject,
} from "@better-context/backend/lib/labs/spec";

const quoted = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

/** The same request for a terminal, or null while an ID is missing. */
export function curlOf(
	endpoint: Endpoint,
	input: JsonObject,
	file?: string,
): string | null {
	const request = split(endpoint, input);
	if ("wrong" in request) return null;
	const { path, query, headers, body } = request;
	const asked = new URLSearchParams();
	const add = (name: string, value: unknown) => {
		if (Array.isArray(value)) asked.append(name, value.join(","));
		else if (typeof value === "object" && value !== null) {
			for (const [key, one] of Object.entries(value)) {
				add(`${name}[${key}]`, one);
			}
		} else asked.append(name, String(value));
	};
	for (const [name, value] of Object.entries(query)) add(name, value);
	const url = `https://api.context.dev/v1${path}${asked.size > 0 ? `?${asked}` : ""}`;
	const lines = [
		`curl -X ${endpoint.method.toUpperCase()} ${quoted(url)}`,
		`-H "Authorization: Bearer $CONTEXT_DEV_API_KEY"`,
		...Object.entries(headers).map(
			([name, value]) => `-H ${quoted(`${name}: ${value}`)}`,
		),
	];
	if (endpoint.file) {
		lines.push(
			"-H 'Content-Type: application/octet-stream'",
			`--data-binary ${quoted(`@${file ?? "file.pdf"}`)}`,
		);
	} else if (endpoint.method !== "get" && Object.keys(body).length > 0) {
		lines.push(
			"-H 'Content-Type: application/json'",
			`-d ${quoted(JSON.stringify(body))}`,
		);
	}
	return lines.join(" \\\n  ");
}
