export const jobSearchStrategyPrompt = {
	name: "job-search-strategy",
	description:
		"Help craft an effective multi-platform job search strategy using Job Ring",
	arguments: [
		{
			name: "target_role",
			description:
				"The type of role you are looking for (e.g. Senior Frontend Engineer)",
			required: true,
		},
		{
			name: "location_preference",
			description:
				'Where you want to work (e.g. "Remote", "New York", "Berlin")',
			required: false,
		},
		{
			name: "experience_years",
			description: "Years of experience you have",
			required: false,
		},
		{
			name: "must_haves",
			description:
				"Non-negotiable requirements (e.g. remote, salary > 150k, specific tech stack)",
			required: false,
		},
	],
	load: async (args: Record<string, string | undefined>) => {
		const targetRole = args.target_role || "Not specified";
		let strategy = "## Job Search Strategy\n\n";
		strategy += `**Target Role:** ${targetRole}\n`;
		if (args.location_preference) {
			strategy += `**Location:** ${args.location_preference}\n`;
		}
		if (args.experience_years) {
			strategy += `**Experience:** ${args.experience_years} years\n`;
		}
		if (args.must_haves) {
			strategy += `**Must-Haves:** ${args.must_haves}\n`;
		}

		strategy += "\n### Recommended Search Approach\n\n";
		strategy +=
			"1. **Start broad with JSearch** — covers Indeed, LinkedIn, Glassdoor, and ZipRecruiter in one query\n";
		strategy +=
			"2. **Check Remotive** if open to remote work — curated remote-only listings\n";
		strategy +=
			"3. **Use Adzuna for salary benchmarking** — run salary_insights to know your market rate\n";
		strategy +=
			"4. **Check USAJOBS** if interested in government/public sector roles\n";
		strategy += "5. **Search Arbeitnow** for EU-based opportunities\n";
		strategy += "6. **Explore The Muse** for company culture insights\n\n";

		strategy += "### Suggested Queries\n\n";
		strategy += "Use these with `job_ring_search`:\n\n";
		strategy += `- Primary: \`${targetRole}\`\n`;

		const role = targetRole.toLowerCase();
		if (role.includes("engineer") || role.includes("developer")) {
			strategy +=
				"- Alternative: Try specific tech keywords (React, Python, etc.)\n";
		}
		if (args.location_preference?.toLowerCase().includes("remote")) {
			strategy += "- Set `isRemote: true` to filter across all sources\n";
		}

		strategy += "\n### Tips\n\n";
		strategy += "- Use `maxResultsPerSource` to control volume per platform\n";
		strategy += "- Use `sources` parameter to target specific platforms\n";
		strategy +=
			"- Check `job_ring_list_sources` to see which sources are active\n";

		return strategy;
	},
};
