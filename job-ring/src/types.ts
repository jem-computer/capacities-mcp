import { z } from "zod";

/**
 * Normalized job listing — every source maps its data to this shape.
 */
export interface NormalizedJob {
	id: string;
	source: string;
	sourceUrl: string;

	title: string;
	company: string;
	companyLogo?: string;
	location: string;
	description: string;

	jobType?: string;
	isRemote: boolean;
	experienceLevel?: string;

	salaryMin?: number;
	salaryMax?: number;
	salaryCurrency?: string;
	salaryPeriod?: string;
	salaryText?: string;

	postedDate?: string;
	expirationDate?: string;
	applyUrl: string;

	category?: string;
	tags?: string[];
	benefits?: string[];
}

/**
 * Zod schema for search criteria accepted by the unified search tool.
 */
export const SearchCriteriaSchema = z.object({
	query: z.string().describe("Job title, keywords, or company name"),

	location: z.string().optional().describe('City, state, country, or "remote"'),
	radius: z
		.number()
		.optional()
		.describe("Search radius in miles from location"),
	country: z
		.string()
		.optional()
		.describe("ISO country code (e.g. us, gb, de) for region-specific sources"),

	jobType: z
		.enum(["full_time", "part_time", "contract", "freelance", "internship"])
		.optional()
		.describe("Employment type filter"),
	isRemote: z.boolean().optional().describe("Filter for remote-only jobs"),
	experienceLevel: z
		.enum(["entry", "mid", "senior", "executive"])
		.optional()
		.describe("Experience level filter"),
	salaryMin: z.number().optional().describe("Minimum salary filter (annual)"),

	sources: z
		.array(z.string())
		.optional()
		.describe(
			"Specific sources to search (e.g. jsearch, adzuna). Empty = all enabled",
		),
	maxResultsPerSource: z
		.number()
		.optional()
		.describe("Max results per source (default: 10)"),

	page: z
		.number()
		.optional()
		.describe("Page number for pagination (default: 1)"),
});

export type SearchCriteria = z.infer<typeof SearchCriteriaSchema>;

/**
 * Interface that every job source module must implement.
 */
export interface JobSource {
	name: string;
	displayName: string;
	description: string;
	requiresAuth: boolean;
	isConfigured: () => boolean;
	search: (criteria: SearchCriteria) => Promise<NormalizedJob[]>;
	getDetails?: (jobId: string) => Promise<NormalizedJob | null>;
}
