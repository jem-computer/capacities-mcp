export const applicationTrackerPrompt = {
	name: "application-tracker",
	description:
		"Generate a structured application tracking entry for a job you are applying to",
	arguments: [
		{
			name: "job_title",
			description: "Title of the position",
			required: true,
		},
		{
			name: "company",
			description: "Company name",
			required: true,
		},
		{
			name: "apply_url",
			description: "Application URL",
			required: false,
		},
		{
			name: "salary_range",
			description: "Expected salary range",
			required: false,
		},
		{
			name: "notes",
			description: "Additional notes about the opportunity",
			required: false,
		},
	],
	load: async (args: Record<string, string | undefined>) => {
		const date = new Date().toISOString().split("T")[0];
		const jobTitle = args.job_title || "Unknown Position";
		const company = args.company || "Unknown Company";
		let entry = `## Application: ${jobTitle} @ ${company}\n\n`;
		entry += "| Field | Value |\n";
		entry += "|-------|-------|\n";
		entry += `| **Position** | ${jobTitle} |\n`;
		entry += `| **Company** | ${company} |\n`;
		entry += `| **Date Applied** | ${date} |\n`;
		entry += "| **Status** | Applied |\n";
		if (args.apply_url) {
			entry += `| **URL** | ${args.apply_url} |\n`;
		}
		if (args.salary_range) {
			entry += `| **Salary Range** | ${args.salary_range} |\n`;
		}
		entry += "\n";

		if (args.notes) {
			entry += `### Notes\n${args.notes}\n\n`;
		}

		entry += "### Timeline\n";
		entry += `- ${date}: Applied\n`;
		entry += "- [ ] Phone screen\n";
		entry += "- [ ] Technical interview\n";
		entry += "- [ ] Final round\n";
		entry += "- [ ] Offer\n";

		return entry;
	},
};
