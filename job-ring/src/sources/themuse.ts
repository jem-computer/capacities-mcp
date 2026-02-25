import { registerSource } from "../config.js";
import type { JobSource, NormalizedJob, SearchCriteria } from "../types.js";

const API_BASE = "https://www.themuse.com/api/public/jobs";

function getApiKey(): string {
	return process.env.THEMUSE_API_KEY || "";
}

function mapLevel(level: string | undefined): string | undefined {
	if (!level) return undefined;
	const map: Record<string, string> = {
		entry: "Entry Level",
		mid: "Mid Level",
		senior: "Senior Level",
	};
	return map[level];
}

function normalize(hit: any): NormalizedJob {
	const locations: string[] = (hit.locations || []).map(
		(l: any) => l.name || "",
	);
	const locationStr = locations.join("; ") || "Not specified";
	const isRemote = locations.some((l: string) =>
		l.toLowerCase().includes("remote"),
	);

	return {
		id: hit.id ? String(hit.id) : "",
		source: "themuse",
		sourceUrl: hit.refs?.landing_page || "",
		title: hit.name || "",
		company: hit.company?.name || "",
		companyLogo: undefined,
		location: locationStr,
		description: hit.contents || "",
		jobType: hit.type || undefined,
		isRemote,
		experienceLevel:
			(hit.levels || []).map((l: any) => l.short_name).join(", ") || undefined,
		postedDate: hit.publication_date || undefined,
		applyUrl: hit.refs?.landing_page || "",
		category:
			(hit.categories || []).map((c: any) => c.name).join(", ") || undefined,
		tags: (hit.tags || []).map((t: any) => t.short_name || t),
	};
}

const themuseSource: JobSource = {
	name: "themuse",
	displayName: "The Muse",
	description:
		"Job listings with company culture profiles and career advice content",
	requiresAuth: false,

	isConfigured() {
		return true; // Works without API key, just lower rate limits
	},

	async search(criteria: SearchCriteria): Promise<NormalizedJob[]> {
		const page = criteria.page ? criteria.page - 1 : 0; // Muse is 0-indexed
		const limit = criteria.maxResultsPerSource || 10;

		const params = new URLSearchParams();
		params.set("page", String(page));

		const apiKey = getApiKey();
		if (apiKey) {
			params.set("api_key", apiKey);
		}

		// The Muse doesn't have free-text search — we use category and location
		if (criteria.location) {
			params.set("location", criteria.location);
		}
		if (criteria.experienceLevel) {
			const mapped = mapLevel(criteria.experienceLevel);
			if (mapped) params.set("level", mapped);
		}

		const response = await fetch(`${API_BASE}?${params.toString()}`);

		if (!response.ok) {
			const text = await response.text();
			throw new Error(`The Muse API error: ${response.status} - ${text}`);
		}

		const data: any = await response.json();
		const allJobs: NormalizedJob[] = (data.results || []).map(normalize);

		// Client-side keyword filter since API doesn't support free-text search
		const query = criteria.query.toLowerCase();
		const filtered = allJobs.filter((job) => {
			const haystack =
				`${job.title} ${job.company} ${job.description} ${job.category || ""}`.toLowerCase();
			return haystack.includes(query);
		});

		if (criteria.isRemote) {
			return filtered.filter((j) => j.isRemote).slice(0, limit);
		}

		return filtered.slice(0, limit);
	},
};

registerSource(themuseSource);
export default themuseSource;
