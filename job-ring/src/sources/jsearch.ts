import { registerSource } from "../config.js";
import type { JobSource, NormalizedJob, SearchCriteria } from "../types.js";

const API_HOST = "jsearch.p.rapidapi.com";
const API_BASE = `https://${API_HOST}`;

function getApiKey(): string {
	return process.env.JSEARCH_API_KEY || "";
}

function headers(): Record<string, string> {
	return {
		"x-rapidapi-key": getApiKey(),
		"x-rapidapi-host": API_HOST,
	};
}

function mapJobType(type: string | undefined): string | undefined {
	if (!type) return undefined;
	const map: Record<string, string> = {
		full_time: "FULLTIME",
		part_time: "PARTTIME",
		contract: "CONTRACTOR",
		freelance: "CONTRACTOR",
		internship: "INTERN",
	};
	return map[type];
}

function normalize(hit: any): NormalizedJob {
	return {
		id: hit.job_id || "",
		source: "jsearch",
		sourceUrl: hit.job_google_link || hit.job_apply_link || "",
		title: hit.job_title || "",
		company: hit.employer_name || "",
		companyLogo: hit.employer_logo || undefined,
		location: [hit.job_city, hit.job_state, hit.job_country]
			.filter(Boolean)
			.join(", "),
		description: hit.job_description || "",
		jobType: hit.job_employment_type?.toLowerCase().replace(/-/g, "_"),
		isRemote: hit.job_is_remote === true,
		experienceLevel: hit.job_required_experience?.experience_level || undefined,
		salaryMin: hit.job_min_salary ?? undefined,
		salaryMax: hit.job_max_salary ?? undefined,
		salaryCurrency: hit.job_salary_currency || undefined,
		salaryPeriod: hit.job_salary_period?.toLowerCase() || undefined,
		salaryText:
			hit.job_min_salary && hit.job_max_salary
				? `${hit.job_salary_currency || "$"}${hit.job_min_salary}-${hit.job_max_salary}/${hit.job_salary_period || "year"}`
				: undefined,
		postedDate: hit.job_posted_at_datetime_utc || undefined,
		expirationDate: hit.job_offer_expiration_datetime_utc || undefined,
		applyUrl: hit.job_apply_link || hit.job_google_link || "",
		category: hit.job_job_title || undefined,
		tags: hit.job_required_skills || undefined,
		benefits: hit.job_highlights?.Benefits || undefined,
	};
}

const jsearchSource: JobSource = {
	name: "jsearch",
	displayName: "JSearch",
	description:
		"Aggregated job search covering Indeed, LinkedIn, Glassdoor, ZipRecruiter and more via Google Jobs",
	requiresAuth: true,

	isConfigured() {
		return !!getApiKey();
	},

	async search(criteria: SearchCriteria): Promise<NormalizedJob[]> {
		const params = new URLSearchParams();
		params.set("query", criteria.query);
		if (criteria.location) {
			params.set("query", `${criteria.query} in ${criteria.location}`);
		}
		params.set("page", String(criteria.page || 1));
		params.set("num_pages", "1");
		if (criteria.isRemote) {
			params.set("remote_jobs_only", "true");
		}
		if (criteria.jobType) {
			const mapped = mapJobType(criteria.jobType);
			if (mapped) params.set("employment_types", mapped);
		}
		if (criteria.radius) {
			params.set("radius", String(criteria.radius));
		}

		const response = await fetch(`${API_BASE}/search?${params.toString()}`, {
			headers: headers(),
		});

		if (!response.ok) {
			const text = await response.text();
			throw new Error(`JSearch API error: ${response.status} - ${text}`);
		}

		const data: any = await response.json();
		const jobs: NormalizedJob[] = (data.data || []).map(normalize);
		const limit = criteria.maxResultsPerSource || 10;
		return jobs.slice(0, limit);
	},

	async getDetails(jobId: string): Promise<NormalizedJob | null> {
		const params = new URLSearchParams({ job_id: jobId });
		const response = await fetch(
			`${API_BASE}/job-details?${params.toString()}`,
			{ headers: headers() },
		);

		if (!response.ok) return null;

		const data: any = await response.json();
		const hits = data.data || [];
		if (hits.length === 0) return null;
		return normalize(hits[0]);
	},
};

registerSource(jsearchSource);
export default jsearchSource;
