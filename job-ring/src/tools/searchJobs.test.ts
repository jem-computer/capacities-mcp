import { describe, expect, test } from "bun:test";

// Import sources to register them
import "../sources/index.js";

import { searchJobsTool } from "./searchJobs.js";

describe("searchJobsTool", () => {
	test("has correct metadata", () => {
		expect(searchJobsTool.name).toBe("job_ring_search");
		expect(searchJobsTool.annotations.readOnlyHint).toBe(true);
	});

	test("returns error when no sources configured", async () => {
		// Search with only auth-required sources that aren't configured
		const result = await searchJobsTool.execute({
			query: "software engineer",
			sources: ["jsearch"], // Not configured without API key
		});
		const parsed = JSON.parse(result);

		// If JSEARCH_API_KEY is not set, should error
		if (!process.env.JSEARCH_API_KEY) {
			expect(parsed.error).toBeDefined();
		}
	});

	test("returns structured results with source breakdown", async () => {
		// Use only no-auth sources for testing
		const result = await searchJobsTool.execute({
			query: "software engineer",
			sources: ["remotive", "arbeitnow"],
			maxResultsPerSource: 2,
		});
		const parsed = JSON.parse(result);

		expect(parsed.totalResults).toBeDefined();
		expect(parsed.sources).toBeArray();
		expect(parsed.jobs).toBeArray();

		// Each source should be in the breakdown
		const sourceNames = parsed.sources.map((s: any) => s.source);
		expect(sourceNames).toContain("remotive");
		expect(sourceNames).toContain("arbeitnow");
	});
});
