import { registerSource } from "../config.js";
import type { JobSource, NormalizedJob, SearchCriteria } from "../types.js";

const API_BASE = "https://remotive.com/api/remote-jobs";

function mapCategory(query: string): string | undefined {
	const lower = query.toLowerCase();
	const categories: Record<string, string> = {
		software: "software-dev",
		developer: "software-dev",
		engineer: "software-dev",
		frontend: "software-dev",
		backend: "software-dev",
		fullstack: "software-dev",
		design: "design",
		designer: "design",
		ux: "design",
		ui: "design",
		marketing: "marketing",
		sales: "sales",
		product: "product",
		data: "data",
		devops: "devops-sysadmin",
		sysadmin: "devops-sysadmin",
		customer: "customer-support",
		support: "customer-support",
		hr: "hr",
		finance: "finance-legal",
		legal: "finance-legal",
		writing: "writing",
		qa: "qa",
		teaching: "teaching",
	};
	for (const [keyword, category] of Object.entries(categories)) {
		if (lower.includes(keyword)) return category;
	}
	return undefined;
}

function normalize(hit: any): NormalizedJob {
	return {
		id: hit.id ? String(hit.id) : "",
		source: "remotive",
		sourceUrl: hit.url || "",
		title: hit.title || "",
		company: hit.company_name || "",
		companyLogo: hit.company_logo || undefined,
		location: hit.candidate_required_location || "Remote",
		description: hit.description || "",
		jobType: hit.job_type?.toLowerCase().replace(/[\s-]+/g, "_") || undefined,
		isRemote: true,
		salaryText: hit.salary || undefined,
		postedDate: hit.publication_date || undefined,
		applyUrl: hit.url || "",
		category: hit.category || undefined,
		tags: hit.tags || undefined,
	};
}

const remotiveSource: JobSource = {
	name: "remotive",
	displayName: "Remotive",
	description: "Curated remote job listings across all categories",
	requiresAuth: false,

	isConfigured() {
		return true;
	},

	async search(criteria: SearchCriteria): Promise<NormalizedJob[]> {
		const params = new URLSearchParams();
		params.set("search", criteria.query);

		const category = mapCategory(criteria.query);
		if (category) {
			params.set("category", category);
		}

		const limit = criteria.maxResultsPerSource || 10;
		params.set("limit", String(limit));

		const response = await fetch(`${API_BASE}?${params.toString()}`);

		if (!response.ok) {
			const text = await response.text();
			throw new Error(`Remotive API error: ${response.status} - ${text}`);
		}

		const data: any = await response.json();
		return (data.jobs || []).map(normalize).slice(0, limit);
	},
};

registerSource(remotiveSource);
export default remotiveSource;
