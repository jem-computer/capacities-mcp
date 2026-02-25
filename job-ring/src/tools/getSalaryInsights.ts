import { z } from "zod";
import { getDefaultCountry } from "../config.js";

const ADZUNA_API_BASE = "https://api.adzuna.com/v1/api";

function getAppId(): string {
	return process.env.ADZUNA_APP_ID || "";
}

function getAppKey(): string {
	return process.env.ADZUNA_APP_KEY || "";
}

export const getSalaryInsightsTool = {
	annotations: {
		openWorldHint: true,
		readOnlyHint: true,
		title: "Salary Insights",
	},
	description:
		"Get salary insights for a job title and location. Powered by Adzuna salary data covering multiple countries.",
	name: "job_ring_salary_insights",
	parameters: z.object({
		jobTitle: z.string().describe("The job title to get salary data for"),
		location: z
			.string()
			.optional()
			.describe("Location to scope salary data (city or region)"),
		country: z
			.string()
			.optional()
			.describe("ISO country code (e.g. us, gb, de). Default: us"),
	}),

	execute: async (args: {
		jobTitle: string;
		location?: string;
		country?: string;
	}) => {
		const appId = getAppId();
		const appKey = getAppKey();

		if (!appId || !appKey) {
			return JSON.stringify({
				error:
					"Salary insights require Adzuna credentials. Set ADZUNA_APP_ID and ADZUNA_APP_KEY.",
			});
		}

		const country = args.country || getDefaultCountry();

		try {
			// Fetch salary histogram
			const histParams = new URLSearchParams();
			histParams.set("app_id", appId);
			histParams.set("app_key", appKey);
			histParams.set("what", args.jobTitle);
			if (args.location) {
				histParams.set("where", args.location);
			}

			const histUrl = `${ADZUNA_API_BASE}/jobs/${country}/history?${histParams.toString()}`;
			const histResponse = await fetch(histUrl);

			let historyData: any = null;
			if (histResponse.ok) {
				historyData = await histResponse.json();
			}

			// Also do a quick search to get actual salary ranges from current listings
			const searchParams = new URLSearchParams();
			searchParams.set("app_id", appId);
			searchParams.set("app_key", appKey);
			searchParams.set("what", args.jobTitle);
			searchParams.set("results_per_page", "25");
			searchParams.set("sort_by", "salary");
			if (args.location) {
				searchParams.set("where", args.location);
			}

			const searchUrl = `${ADZUNA_API_BASE}/jobs/${country}/search/1?${searchParams.toString()}`;
			const searchResponse = await fetch(searchUrl);

			let salaryStats: any = null;
			if (searchResponse.ok) {
				const searchData: any = await searchResponse.json();
				const salaries = (searchData.results || [])
					.filter((j: any) => j.salary_min || j.salary_max)
					.map((j: any) => ({
						min: j.salary_min,
						max: j.salary_max,
						title: j.title,
						company: j.company?.display_name,
					}));

				if (salaries.length > 0) {
					const allMins = salaries
						.map((s: any) => s.min)
						.filter(Boolean) as number[];
					const allMaxes = salaries
						.map((s: any) => s.max)
						.filter(Boolean) as number[];

					salaryStats = {
						sampleSize: salaries.length,
						lowestMin: Math.min(...allMins),
						highestMax: Math.max(...allMaxes),
						averageMin:
							allMins.reduce((a: number, b: number) => a + b, 0) /
							allMins.length,
						averageMax:
							allMaxes.reduce((a: number, b: number) => a + b, 0) /
							allMaxes.length,
						samples: salaries.slice(0, 5),
					};
				}
			}

			return JSON.stringify(
				{
					jobTitle: args.jobTitle,
					location: args.location || "any",
					country,
					salaryHistory: historyData?.month
						? Object.entries(historyData.month)
								.slice(-12)
								.map(([month, avg]) => ({
									month,
									averageSalary: avg,
								}))
						: null,
					currentListings: salaryStats,
				},
				null,
				2,
			);
		} catch (error) {
			throw new Error(
				`Failed to get salary insights: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	},
};
