import { describe, expect, test } from "bun:test";
import { SearchCriteriaSchema } from "./types.js";

describe("SearchCriteriaSchema", () => {
	test("accepts minimal valid input", () => {
		const result = SearchCriteriaSchema.safeParse({
			query: "software engineer",
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.query).toBe("software engineer");
		}
	});

	test("accepts full input", () => {
		const result = SearchCriteriaSchema.safeParse({
			query: "frontend developer",
			location: "New York",
			radius: 50,
			country: "us",
			jobType: "full_time",
			isRemote: true,
			experienceLevel: "senior",
			salaryMin: 100000,
			sources: ["jsearch", "remotive"],
			maxResultsPerSource: 5,
			page: 2,
		});
		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.data.query).toBe("frontend developer");
			expect(result.data.jobType).toBe("full_time");
			expect(result.data.isRemote).toBe(true);
			expect(result.data.sources).toEqual(["jsearch", "remotive"]);
		}
	});

	test("rejects missing query", () => {
		const result = SearchCriteriaSchema.safeParse({});
		expect(result.success).toBe(false);
	});

	test("rejects invalid jobType", () => {
		const result = SearchCriteriaSchema.safeParse({
			query: "test",
			jobType: "invalid_type",
		});
		expect(result.success).toBe(false);
	});

	test("rejects invalid experienceLevel", () => {
		const result = SearchCriteriaSchema.safeParse({
			query: "test",
			experienceLevel: "beginner",
		});
		expect(result.success).toBe(false);
	});
});
