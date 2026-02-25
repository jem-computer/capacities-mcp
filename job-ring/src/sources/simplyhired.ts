import { registerSource } from "../config.js";
import type { JobSource, NormalizedJob, SearchCriteria } from "../types.js";

/**
 * SimplyHired source — scrapes the public job search page.
 * Uses the kdkiss-style approach: fetch the HTML and parse structured data.
 * Note: This is fragile and may break if SimplyHired changes their markup.
 */

const BASE_URL = "https://www.simplyhired.com/search";

function buildUrl(criteria: SearchCriteria): string {
	const params = new URLSearchParams();
	params.set("q", criteria.query);
	if (criteria.location) {
		params.set("l", criteria.location);
	}
	if (criteria.page && criteria.page > 1) {
		params.set("pn", String(criteria.page));
	}
	return `${BASE_URL}?${params.toString()}`;
}

function parseJobsFromHtml(html: string): NormalizedJob[] {
	const jobs: NormalizedJob[] = [];

	// Look for JSON-LD structured data first (most reliable)
	const jsonLdMatch = html.match(
		/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
	);
	if (jsonLdMatch) {
		for (const match of jsonLdMatch) {
			try {
				const jsonStr = match.replace(/<script[^>]*>|<\/script>/gi, "");
				const data = JSON.parse(jsonStr);
				const items = Array.isArray(data)
					? data
					: data.itemListElement || [data];
				for (const item of items) {
					const job = item.item || item;
					if (job["@type"] === "JobPosting" || job.title) {
						jobs.push({
							id: job.identifier?.value || job.url || String(jobs.length),
							source: "simplyhired",
							sourceUrl: job.url || "",
							title: job.title || "",
							company: job.hiringOrganization?.name || "",
							location:
								job.jobLocation?.address?.addressLocality ||
								job.jobLocation?.name ||
								"",
							description: job.description || "",
							jobType: job.employmentType
								?.toLowerCase()
								.replace(/[\s-]+/g, "_"),
							isRemote:
								job.jobLocationType === "TELECOMMUTE" ||
								(job.title || "").toLowerCase().includes("remote"),
							salaryText: job.baseSalary
								? `${job.baseSalary.currency || "$"}${job.baseSalary.value?.minValue || ""}-${job.baseSalary.value?.maxValue || ""}`
								: undefined,
							salaryMin: job.baseSalary?.value?.minValue ?? undefined,
							salaryMax: job.baseSalary?.value?.maxValue ?? undefined,
							salaryCurrency: job.baseSalary?.currency || undefined,
							salaryPeriod:
								job.baseSalary?.value?.unitText?.toLowerCase() || undefined,
							postedDate: job.datePosted || undefined,
							expirationDate: job.validThrough || undefined,
							applyUrl: job.url || "",
						});
					}
				}
			} catch {
				// JSON parse failed, skip this block
			}
		}
	}

	// Fallback: parse article/card elements with regex
	if (jobs.length === 0) {
		const cardPattern =
			/<article[^>]*class="[^"]*job[^"]*"[^>]*>([\s\S]*?)<\/article>/gi;
		let cardMatch = cardPattern.exec(html);
		while (cardMatch !== null) {
			const card = cardMatch[1];
			const titleMatch =
				card.match(/<a[^>]*data-testid="[^"]*title[^"]*"[^>]*>([^<]+)<\/a>/i) ||
				card.match(/<h[23][^>]*>.*?<a[^>]*>([^<]+)<\/a>/i);
			const companyMatch =
				card.match(
					/<span[^>]*data-testid="[^"]*company[^"]*"[^>]*>([^<]+)<\/span>/i,
				) ||
				card.match(/<span[^>]*class="[^"]*company[^"]*"[^>]*>([^<]+)<\/span>/i);
			const locationMatch =
				card.match(
					/<span[^>]*data-testid="[^"]*location[^"]*"[^>]*>([^<]+)<\/span>/i,
				) ||
				card.match(
					/<span[^>]*class="[^"]*location[^"]*"[^>]*>([^<]+)<\/span>/i,
				);
			const linkMatch = card.match(/<a[^>]*href="([^"]+)"[^>]*>/i);

			if (titleMatch) {
				const href = linkMatch?.[1] || "";
				const fullUrl = href.startsWith("http")
					? href
					: `https://www.simplyhired.com${href}`;
				jobs.push({
					id: href || String(jobs.length),
					source: "simplyhired",
					sourceUrl: fullUrl,
					title: titleMatch[1].trim(),
					company: companyMatch?.[1]?.trim() || "",
					location: locationMatch?.[1]?.trim() || "",
					description: "",
					isRemote:
						(locationMatch?.[1] || "").toLowerCase().includes("remote") ||
						(titleMatch[1] || "").toLowerCase().includes("remote"),
					applyUrl: fullUrl,
				});
			}
			cardMatch = cardPattern.exec(html);
		}
	}

	return jobs;
}

const simplyhiredSource: JobSource = {
	name: "simplyhired",
	displayName: "SimplyHired",
	description: "Job search aggregator with broad coverage via web scraping",
	requiresAuth: false,

	isConfigured() {
		return true;
	},

	async search(criteria: SearchCriteria): Promise<NormalizedJob[]> {
		const limit = criteria.maxResultsPerSource || 10;
		const url = buildUrl(criteria);

		const response = await fetch(url, {
			headers: {
				"User-Agent":
					"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
				Accept: "text/html,application/xhtml+xml",
				"Accept-Language": "en-US,en;q=0.9",
			},
		});

		if (!response.ok) {
			throw new Error(
				`SimplyHired scrape error: ${response.status} - ${response.statusText}`,
			);
		}

		const html = await response.text();
		const jobs = parseJobsFromHtml(html);
		return jobs.slice(0, limit);
	},
};

registerSource(simplyhiredSource);
export default simplyhiredSource;
