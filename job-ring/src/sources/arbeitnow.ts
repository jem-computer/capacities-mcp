import { registerSource } from "../config.js";
import type { JobSource, NormalizedJob, SearchCriteria } from "../types.js";

const API_BASE = "https://www.arbeitnow.com/api/job-board-api";

function normalize(hit: any): NormalizedJob {
	const tags: string[] = hit.tags || [];
	return {
		id: hit.slug || "",
		source: "arbeitnow",
		sourceUrl: hit.url || "",
		title: hit.title || "",
		company: hit.company_name || "",
		companyLogo: hit.company_logo || undefined,
		location: hit.location || "",
		description: hit.description || "",
		jobType: undefined,
		isRemote: hit.remote === true,
		postedDate: hit.created_at
			? new Date(hit.created_at * 1000).toISOString()
			: undefined,
		applyUrl: hit.url || "",
		tags,
	};
}

const arbeitnowSource: JobSource = {
	name: "arbeitnow",
	displayName: "Arbeitnow",
	description: "European job listings, especially strong in DACH region",
	requiresAuth: false,

	isConfigured() {
		return true;
	},

	async search(criteria: SearchCriteria): Promise<NormalizedJob[]> {
		const page = criteria.page || 1;
		const limit = criteria.maxResultsPerSource || 10;

		const response = await fetch(`${API_BASE}?page=${page}`);

		if (!response.ok) {
			const text = await response.text();
			throw new Error(`Arbeitnow API error: ${response.status} - ${text}`);
		}

		const data: any = await response.json();
		const allJobs: NormalizedJob[] = (data.data || []).map(normalize);

		// Arbeitnow doesn't support keyword search — filter client-side
		const query = criteria.query.toLowerCase();
		const filtered = allJobs.filter((job) => {
			const haystack =
				`${job.title} ${job.company} ${job.description} ${(job.tags || []).join(" ")}`.toLowerCase();
			return haystack.includes(query);
		});

		// Apply remote filter if requested
		if (criteria.isRemote) {
			return filtered.filter((j) => j.isRemote).slice(0, limit);
		}

		return filtered.slice(0, limit);
	},
};

registerSource(arbeitnowSource);
export default arbeitnowSource;
