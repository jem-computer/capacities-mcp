import { getDefaultCountry } from "../config.js";
import { registerSource } from "../config.js";
import type { JobSource, NormalizedJob, SearchCriteria } from "../types.js";

const API_BASE = "https://api.adzuna.com/v1/api";

function getAppId(): string {
	return process.env.ADZUNA_APP_ID || "";
}

function getAppKey(): string {
	return process.env.ADZUNA_APP_KEY || "";
}

function mapJobType(type: string | undefined): string | undefined {
	if (!type) return undefined;
	const map: Record<string, string> = {
		full_time: "full_time",
		part_time: "part_time",
		contract: "contract",
	};
	return map[type];
}

function normalize(hit: any): NormalizedJob {
	return {
		id: hit.id ? String(hit.id) : "",
		source: "adzuna",
		sourceUrl: hit.redirect_url || "",
		title: hit.title || "",
		company: hit.company?.display_name || "",
		location: hit.location?.display_name || "",
		description: hit.description || "",
		jobType: hit.contract_type || undefined,
		isRemote:
			(hit.title || "").toLowerCase().includes("remote") ||
			(hit.description || "").toLowerCase().includes("remote"),
		salaryMin: hit.salary_min ?? undefined,
		salaryMax: hit.salary_max ?? undefined,
		salaryCurrency: "GBP",
		salaryPeriod: "yearly",
		salaryText:
			hit.salary_min && hit.salary_max
				? `£${Math.round(hit.salary_min)}-£${Math.round(hit.salary_max)}/year`
				: undefined,
		postedDate: hit.created || undefined,
		applyUrl: hit.redirect_url || "",
		category: hit.category?.label || undefined,
	};
}

const adzunaSource: JobSource = {
	name: "adzuna",
	displayName: "Adzuna",
	description:
		"International job search across 12+ countries with salary data and market insights",
	requiresAuth: true,

	isConfigured() {
		return !!getAppId() && !!getAppKey();
	},

	async search(criteria: SearchCriteria): Promise<NormalizedJob[]> {
		const country = criteria.country || getDefaultCountry();
		const page = criteria.page || 1;
		const limit = criteria.maxResultsPerSource || 10;

		const params = new URLSearchParams();
		params.set("app_id", getAppId());
		params.set("app_key", getAppKey());
		params.set("results_per_page", String(limit));
		params.set("what", criteria.query);

		if (criteria.location) {
			params.set("where", criteria.location);
		}
		if (criteria.salaryMin) {
			params.set("salary_min", String(criteria.salaryMin));
		}
		if (criteria.jobType) {
			const mapped = mapJobType(criteria.jobType);
			if (mapped) params.set("contract_type", mapped);
		}

		const url = `${API_BASE}/jobs/${country}/search/${page}?${params.toString()}`;
		const response = await fetch(url);

		if (!response.ok) {
			const text = await response.text();
			throw new Error(`Adzuna API error: ${response.status} - ${text}`);
		}

		const data: any = await response.json();
		return (data.results || []).map(normalize).slice(0, limit);
	},
};

registerSource(adzunaSource);
export default adzunaSource;
