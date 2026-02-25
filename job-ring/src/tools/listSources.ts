import { z } from "zod";
import { getAllSources, getEnabledSourceNames } from "../config.js";

export const listSourcesTool = {
	annotations: {
		openWorldHint: true,
		readOnlyHint: true,
		title: "List Job Sources",
	},
	description:
		"List all available job search sources, their status, and whether they are configured with valid credentials",
	name: "job_ring_list_sources",
	parameters: z.object({}),

	execute: async () => {
		const allSources = getAllSources();
		const enabledNames = getEnabledSourceNames();

		const sourceInfo = allSources.map((source) => ({
			name: source.name,
			displayName: source.displayName,
			description: source.description,
			requiresAuth: source.requiresAuth,
			authConfigured: source.isConfigured(),
			enabled: enabledNames.includes(source.name) && source.isConfigured(),
			supportsDetails: !!source.getDetails,
		}));

		return JSON.stringify(
			{
				totalSources: sourceInfo.length,
				enabledCount: sourceInfo.filter((s) => s.enabled).length,
				sources: sourceInfo,
			},
			null,
			2,
		);
	},
};
