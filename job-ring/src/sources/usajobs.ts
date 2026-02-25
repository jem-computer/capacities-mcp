import { registerSource } from "../config.js";
import type { JobSource, NormalizedJob, SearchCriteria } from "../types.js";

const API_BASE = "https://data.usajobs.gov/api/Search";

function getApiKey(): string {
	return process.env.USAJOBS_API_KEY || "";
}

function getEmail(): string {
	return process.env.USAJOBS_EMAIL || "";
}

function normalize(hit: any): NormalizedJob {
	const pos = hit.MatchedObjectDescriptor || {};
	const detail = pos.PositionLocationDisplay || "";
	const salary = pos.PositionRemuneration?.[0] || {};

	return {
		id: pos.PositionID || "",
		source: "usajobs",
		sourceUrl: pos.PositionURI || pos.ApplyURI?.[0] || "",
		title: pos.PositionTitle || "",
		company: pos.OrganizationName || pos.DepartmentName || "",
		location:
			detail ||
			pos.PositionLocation?.map((l: any) => l.LocationName).join("; ") ||
			"",
		description:
			pos.QualificationSummary || pos.UserArea?.Details?.JobSummary || "",
		jobType: pos.PositionSchedule?.[0]?.Name || undefined,
		isRemote:
			detail.toLowerCase().includes("remote") ||
			detail.toLowerCase().includes("telework"),
		salaryMin: salary.MinimumRange ? Number(salary.MinimumRange) : undefined,
		salaryMax: salary.MaximumRange ? Number(salary.MaximumRange) : undefined,
		salaryCurrency: "USD",
		salaryPeriod: salary.Description?.toLowerCase() || "yearly",
		salaryText:
			salary.MinimumRange && salary.MaximumRange
				? `$${salary.MinimumRange}-$${salary.MaximumRange}/${salary.Description || "Per Year"}`
				: undefined,
		postedDate: pos.PublicationStartDate || undefined,
		expirationDate: pos.ApplicationCloseDate || undefined,
		applyUrl: pos.ApplyURI?.[0] || pos.PositionURI || "",
		category: pos.JobCategory?.[0]?.Name || undefined,
	};
}

const usajobsSource: JobSource = {
	name: "usajobs",
	displayName: "USAJOBS",
	description:
		"Official US Government job listings across all federal agencies",
	requiresAuth: true,

	isConfigured() {
		return !!getApiKey() && !!getEmail();
	},

	async search(criteria: SearchCriteria): Promise<NormalizedJob[]> {
		const page = criteria.page || 1;
		const limit = criteria.maxResultsPerSource || 10;

		const params = new URLSearchParams();
		params.set("Keyword", criteria.query);
		params.set("ResultsPerPage", String(limit));
		params.set("Page", String(page));

		if (criteria.location) {
			params.set("LocationName", criteria.location);
		}
		if (criteria.radius) {
			params.set("Radius", String(criteria.radius));
		}
		if (criteria.salaryMin) {
			params.set("RemunerationMinimumAmount", String(criteria.salaryMin));
		}

		const response = await fetch(`${API_BASE}?${params.toString()}`, {
			headers: {
				"Authorization-Key": getApiKey(),
				"User-Agent": getEmail(),
				Host: "data.usajobs.gov",
			},
		});

		if (!response.ok) {
			const text = await response.text();
			throw new Error(`USAJOBS API error: ${response.status} - ${text}`);
		}

		const data: any = await response.json();
		const items = data.SearchResult?.SearchResultItems || [];
		return items.map(normalize).slice(0, limit);
	},
};

registerSource(usajobsSource);
export default usajobsSource;
