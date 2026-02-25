import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
	getAllSources,
	getDefaultCountry,
	getEnabledSourceNames,
	getMaxResultsPerSource,
	getSource,
	registerSource,
} from "./config.js";
import type { JobSource, NormalizedJob, SearchCriteria } from "./types.js";

// Import sources to trigger registration
import "./sources/index.js";

describe("config", () => {
	describe("source registry", () => {
		test("all 7 sources are registered after import", () => {
			const sources = getAllSources();
			expect(sources.length).toBe(7);
		});

		test("can retrieve a source by name", () => {
			const jsearch = getSource("jsearch");
			expect(jsearch).toBeDefined();
			expect(jsearch?.displayName).toBe("JSearch");
		});

		test("returns undefined for unknown source", () => {
			expect(getSource("nonexistent")).toBeUndefined();
		});

		test("each source has required properties", () => {
			for (const source of getAllSources()) {
				expect(source.name).toBeTruthy();
				expect(source.displayName).toBeTruthy();
				expect(source.description).toBeTruthy();
				expect(typeof source.requiresAuth).toBe("boolean");
				expect(typeof source.isConfigured).toBe("function");
				expect(typeof source.search).toBe("function");
			}
		});
	});

	describe("getEnabledSourceNames", () => {
		const originalEnv = process.env.JOB_RING_SOURCES;

		afterEach(() => {
			if (originalEnv === undefined) {
				process.env.JOB_RING_SOURCES = undefined;
			} else {
				process.env.JOB_RING_SOURCES = originalEnv;
			}
		});

		test("returns all sources when env var not set", () => {
			process.env.JOB_RING_SOURCES = undefined;
			const names = getEnabledSourceNames();
			expect(names).toContain("jsearch");
			expect(names).toContain("adzuna");
			expect(names).toContain("remotive");
			expect(names).toContain("arbeitnow");
			expect(names).toContain("themuse");
			expect(names).toContain("usajobs");
			expect(names).toContain("simplyhired");
		});

		test("returns filtered sources from env var", () => {
			process.env.JOB_RING_SOURCES = "jsearch,remotive";
			const names = getEnabledSourceNames();
			expect(names).toEqual(["jsearch", "remotive"]);
		});

		test("trims whitespace", () => {
			process.env.JOB_RING_SOURCES = " jsearch , remotive ";
			const names = getEnabledSourceNames();
			expect(names).toEqual(["jsearch", "remotive"]);
		});
	});

	describe("getDefaultCountry", () => {
		const originalEnv = process.env.JOB_RING_DEFAULT_COUNTRY;

		afterEach(() => {
			if (originalEnv === undefined) {
				process.env.JOB_RING_DEFAULT_COUNTRY = undefined;
			} else {
				process.env.JOB_RING_DEFAULT_COUNTRY = originalEnv;
			}
		});

		test("defaults to 'us'", () => {
			process.env.JOB_RING_DEFAULT_COUNTRY = undefined;
			expect(getDefaultCountry()).toBe("us");
		});

		test("reads from env var", () => {
			process.env.JOB_RING_DEFAULT_COUNTRY = "gb";
			expect(getDefaultCountry()).toBe("gb");
		});
	});

	describe("getMaxResultsPerSource", () => {
		const originalEnv = process.env.JOB_RING_MAX_RESULTS_PER_SOURCE;

		afterEach(() => {
			if (originalEnv === undefined) {
				process.env.JOB_RING_MAX_RESULTS_PER_SOURCE = undefined;
			} else {
				process.env.JOB_RING_MAX_RESULTS_PER_SOURCE = originalEnv;
			}
		});

		test("defaults to 10", () => {
			process.env.JOB_RING_MAX_RESULTS_PER_SOURCE = undefined;
			expect(getMaxResultsPerSource()).toBe(10);
		});

		test("reads from env var", () => {
			process.env.JOB_RING_MAX_RESULTS_PER_SOURCE = "25";
			expect(getMaxResultsPerSource()).toBe(25);
		});
	});
});
