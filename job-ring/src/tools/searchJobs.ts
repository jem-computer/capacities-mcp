import {
	getEnabledSources,
	getMaxResultsPerSource,
	getSource,
} from "../config.js";
import type { NormalizedJob } from "../types.js";
import { SearchCriteriaSchema } from "../types.js";

/**
 * Deduplicates jobs by normalized title + company.
 * When duplicates found, keeps the one with more data (longer description).
 */
function deduplicateJobs(jobs: NormalizedJob[]): NormalizedJob[] {
	const seen = new Map<string, NormalizedJob>();

	for (const job of jobs) {
		const key = `${job.title.toLowerCase().trim()}|${job.company.toLowerCase().trim()}`;
		const existing = seen.get(key);
		if (!existing || job.description.length > existing.description.length) {
			// If merging, note both sources
			if (existing && existing.source !== job.source) {
				job.tags = [...(job.tags || []), `also-on:${existing.source}`];
			}
			seen.set(key, job);
		}
	}

	return Array.from(seen.values());
}

export const searchJobsTool = {
	annotations: {
		openWorldHint: true,
		readOnlyHint: true,
		title: "Search Jobs",
	},
	description:
		"Search for jobs across all enabled platforms (JSearch/Indeed, Adzuna, Remotive, USAJOBS, and more). Returns normalized results from multiple sources.",
	name: "job_ring_search",
	parameters: SearchCriteriaSchema,

	execute: async (args: {
		query: string;
		location?: string;
		radius?: number;
		country?: string;
		jobType?:
			| "full_time"
			| "part_time"
			| "contract"
			| "freelance"
			| "internship";
		isRemote?: boolean;
		experienceLevel?: "entry" | "mid" | "senior" | "executive";
		salaryMin?: number;
		sources?: string[];
		maxResultsPerSource?: number;
		page?: number;
	}) => {
		const criteria = {
			...args,
			maxResultsPerSource: args.maxResultsPerSource || getMaxResultsPerSource(),
		};

		// Determine which sources to query
		let sources = getEnabledSources();
		if (args.sources && args.sources.length > 0) {
			sources = args.sources
				.map((name) => getSource(name))
				.filter((s): s is NonNullable<typeof s> => !!s && s.isConfigured());
		}

		if (sources.length === 0) {
			return JSON.stringify({
				error:
					"No job sources are configured. Set API keys in environment variables.",
				hint: "Run job_ring_list_sources to see available sources and their requirements.",
			});
		}

		// Fan out to all sources concurrently
		const results = await Promise.allSettled(
			sources.map(async (source) => {
				try {
					const jobs = await source.search(criteria);
					return { source: source.name, jobs, error: null };
				} catch (error) {
					return {
						source: source.name,
						jobs: [] as NormalizedJob[],
						error: error instanceof Error ? error.message : String(error),
					};
				}
			}),
		);

		const allJobs: NormalizedJob[] = [];
		const sourceResults: Array<{
			source: string;
			count: number;
			error: string | null;
		}> = [];

		for (const result of results) {
			if (result.status === "fulfilled") {
				allJobs.push(...result.value.jobs);
				sourceResults.push({
					source: result.value.source,
					count: result.value.jobs.length,
					error: result.value.error,
				});
			} else {
				sourceResults.push({
					source: "unknown",
					count: 0,
					error: result.reason?.message || "Unknown error",
				});
			}
		}

		const deduplicated = deduplicateJobs(allJobs);

		return JSON.stringify(
			{
				totalResults: deduplicated.length,
				sources: sourceResults,
				jobs: deduplicated,
			},
			null,
			2,
		);
	},
};
