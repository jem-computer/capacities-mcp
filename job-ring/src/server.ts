#!/usr/bin/env node
import { FastMCP } from "fastmcp";

// Register all sources (side-effect imports trigger self-registration)
import "./sources/index.js";

import {
	getJobDetailsTool,
	getSalaryInsightsTool,
	listSourcesTool,
	searchJobsTool,
} from "./tools/index.js";

import {
	applicationTrackerPrompt,
	jobSearchStrategyPrompt,
} from "./prompts/index.js";

const server = new FastMCP({
	name: "Job Ring",
	version: "0.1.0",
});

// Register all tools
server.addTool(searchJobsTool);
server.addTool(listSourcesTool);
server.addTool(getJobDetailsTool);
server.addTool(getSalaryInsightsTool);

// Register all prompts
server.addPrompt(jobSearchStrategyPrompt);
server.addPrompt(applicationTrackerPrompt);

// Transport selection:
//   --http    → Streamable HTTP (for Cowork / remote MCP clients)
//   default   → stdio (local CLI / Claude Desktop)
const port = Number(process.env.JOB_RING_PORT || "8080");

if (process.argv.includes("--http")) {
	server.start({
		transportType: "httpStream",
		httpStream: { port },
	});
} else {
	server.start({
		transportType: "stdio",
	});
}
