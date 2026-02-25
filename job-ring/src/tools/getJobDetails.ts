import { z } from "zod";
import { getSource } from "../config.js";

export const getJobDetailsTool = {
	annotations: {
		openWorldHint: true,
		readOnlyHint: true,
		title: "Get Job Details",
	},
	description:
		"Get full details for a specific job listing by its ID and source platform",
	name: "job_ring_job_details",
	parameters: z.object({
		jobId: z.string().describe("The job ID from the search results"),
		source: z
			.string()
			.describe(
				'The source platform name (e.g. "jsearch", "adzuna", "remotive")',
			),
	}),

	execute: async (args: { jobId: string; source: string }) => {
		const source = getSource(args.source);
		if (!source) {
			return JSON.stringify({
				error: `Unknown source: ${args.source}`,
				hint: "Run job_ring_list_sources to see available sources.",
			});
		}

		if (!source.isConfigured()) {
			return JSON.stringify({
				error: `Source "${args.source}" is not configured. Missing API credentials.`,
			});
		}

		if (!source.getDetails) {
			return JSON.stringify({
				error: `Source "${args.source}" does not support fetching individual job details.`,
				hint: "The job information from search results is the complete data available for this source.",
			});
		}

		try {
			const job = await source.getDetails(args.jobId);
			if (!job) {
				return JSON.stringify({
					error: `Job not found: ${args.jobId} on ${args.source}`,
				});
			}
			return JSON.stringify(job, null, 2);
		} catch (error) {
			throw new Error(
				`Failed to get job details: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	},
};
