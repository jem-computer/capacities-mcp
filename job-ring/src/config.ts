import type { JobSource } from "./types.js";

const ALL_SOURCE_NAMES = [
	"jsearch",
	"adzuna",
	"remotive",
	"themuse",
	"usajobs",
	"arbeitnow",
	"simplyhired",
] as const;

export type SourceName = (typeof ALL_SOURCE_NAMES)[number];

/**
 * Source registry — populated at startup by each source module.
 */
const registry = new Map<string, JobSource>();

export function registerSource(source: JobSource): void {
	registry.set(source.name, source);
}

export function getSource(name: string): JobSource | undefined {
	return registry.get(name);
}

export function getAllSources(): JobSource[] {
	return Array.from(registry.values());
}

/**
 * Returns only the sources that are both enabled (via env) and configured (auth present).
 */
export function getEnabledSources(): JobSource[] {
	const enabledNames = getEnabledSourceNames();
	return getAllSources().filter(
		(s) => enabledNames.includes(s.name) && s.isConfigured(),
	);
}

/**
 * Read JOB_RING_SOURCES env var, falling back to all sources.
 */
export function getEnabledSourceNames(): string[] {
	const env = process.env.JOB_RING_SOURCES;
	if (env) {
		return env
			.split(",")
			.map((s) => s.trim().toLowerCase())
			.filter(Boolean);
	}
	return [...ALL_SOURCE_NAMES];
}

export function getDefaultCountry(): string {
	return process.env.JOB_RING_DEFAULT_COUNTRY || "us";
}

export function getMaxResultsPerSource(): number {
	const val = process.env.JOB_RING_MAX_RESULTS_PER_SOURCE;
	return val ? Number.parseInt(val, 10) : 10;
}
