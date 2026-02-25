import { describe, expect, test } from "bun:test";

// Import sources to register them
import "../sources/index.js";

import { listSourcesTool } from "./listSources.js";

describe("listSourcesTool", () => {
	test("has correct metadata", () => {
		expect(listSourcesTool.name).toBe("job_ring_list_sources");
		expect(listSourcesTool.annotations.readOnlyHint).toBe(true);
	});

	test("returns all registered sources", async () => {
		const result = await listSourcesTool.execute({});
		const parsed = JSON.parse(result);

		expect(parsed.totalSources).toBe(7);
		expect(parsed.sources).toBeArray();

		const names = parsed.sources.map((s: any) => s.name);
		expect(names).toContain("jsearch");
		expect(names).toContain("adzuna");
		expect(names).toContain("remotive");
		expect(names).toContain("arbeitnow");
		expect(names).toContain("themuse");
		expect(names).toContain("usajobs");
		expect(names).toContain("simplyhired");
	});

	test("no-auth sources show as configured", async () => {
		const result = await listSourcesTool.execute({});
		const parsed = JSON.parse(result);

		const remotive = parsed.sources.find((s: any) => s.name === "remotive");
		expect(remotive.requiresAuth).toBe(false);
		expect(remotive.authConfigured).toBe(true);

		const arbeitnow = parsed.sources.find((s: any) => s.name === "arbeitnow");
		expect(arbeitnow.requiresAuth).toBe(false);
		expect(arbeitnow.authConfigured).toBe(true);
	});

	test("auth-required sources show as not configured without env vars", async () => {
		const result = await listSourcesTool.execute({});
		const parsed = JSON.parse(result);

		const jsearch = parsed.sources.find((s: any) => s.name === "jsearch");
		expect(jsearch.requiresAuth).toBe(true);
		// Without JSEARCH_API_KEY set, should be false
		if (!process.env.JSEARCH_API_KEY) {
			expect(jsearch.authConfigured).toBe(false);
		}
	});
});
