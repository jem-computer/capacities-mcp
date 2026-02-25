import { describe, expect, test } from "bun:test";

// Import sources to register them
import "../sources/index.js";

import { getJobDetailsTool } from "./getJobDetails.js";

describe("getJobDetailsTool", () => {
	test("has correct metadata", () => {
		expect(getJobDetailsTool.name).toBe("job_ring_job_details");
		expect(getJobDetailsTool.annotations.readOnlyHint).toBe(true);
	});

	test("returns error for unknown source", async () => {
		const result = await getJobDetailsTool.execute({
			jobId: "123",
			source: "nonexistent",
		});
		const parsed = JSON.parse(result);
		expect(parsed.error).toContain("Unknown source");
	});

	test("returns error for source without getDetails", async () => {
		const result = await getJobDetailsTool.execute({
			jobId: "123",
			source: "remotive",
		});
		const parsed = JSON.parse(result);
		expect(parsed.error).toContain("does not support");
	});

	test("returns error for unconfigured auth-required source", async () => {
		if (!process.env.JSEARCH_API_KEY) {
			const result = await getJobDetailsTool.execute({
				jobId: "123",
				source: "jsearch",
			});
			const parsed = JSON.parse(result);
			expect(parsed.error).toContain("not configured");
		}
	});
});
