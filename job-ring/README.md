# Job Ring MCP Server

> One Search to Rule them All

A unified job search MCP server that searches across multiple job platforms through a single interface. Built with [FastMCP](https://github.com/jlowin/fastmcp), TypeScript, and Zod.

## Sources

| Source | Coverage | Auth Required |
|--------|----------|---------------|
| **JSearch** | Indeed, LinkedIn, Glassdoor, ZipRecruiter via Google Jobs | RapidAPI key |
| **Adzuna** | 12+ countries with salary data | App ID + Key |
| **Remotive** | Curated remote-only jobs | None |
| **Arbeitnow** | European jobs (DACH region) | None |
| **The Muse** | Company culture + job listings | Optional |
| **USAJOBS** | US Government positions | API key + email |
| **SimplyHired** | Broad aggregator (scraped) | None |

## Quick Start

```bash
# Install dependencies
bun install

# Copy env file and add your API keys
cp .env.example .env

# Run in stdio mode (for Claude Desktop / Claude Code)
bun run start

# Run in HTTP mode (for Cowork / remote MCP clients)
bun run serve

# Development mode with FastMCP inspector
bun run dev
```

## MCP Tools

### `job_ring_search`
Search for jobs across all enabled platforms.

```json
{
  "query": "senior frontend engineer",
  "location": "San Francisco",
  "isRemote": true,
  "jobType": "full_time",
  "experienceLevel": "senior",
  "salaryMin": 150000,
  "sources": ["jsearch", "remotive"],
  "maxResultsPerSource": 5
}
```

### `job_ring_list_sources`
List all available sources and their configuration status. No parameters.

### `job_ring_job_details`
Get full details for a specific job.

```json
{
  "jobId": "abc123",
  "source": "jsearch"
}
```

### `job_ring_salary_insights`
Get salary data for a role and location (powered by Adzuna).

```json
{
  "jobTitle": "Software Engineer",
  "location": "London",
  "country": "gb"
}
```

## MCP Prompts

- **`job-search-strategy`** — Generate a multi-platform search strategy for your target role
- **`application-tracker`** — Create a structured tracking entry for a job application

## Transport Modes

| Mode | Command | Use Case |
|------|---------|----------|
| stdio | `bun run start` | Claude Desktop, Claude Code |
| HTTP Stream | `bun run serve` | Cowork, remote MCP clients |

Set the port with `JOB_RING_PORT` (default: 8080).

## Configuration

### API Keys

```bash
# Primary — covers Indeed, LinkedIn, Glassdoor, ZipRecruiter
JSEARCH_API_KEY=your_rapidapi_key

# International + salary data
ADZUNA_APP_ID=your_app_id
ADZUNA_APP_KEY=your_app_key

# US Government jobs
USAJOBS_API_KEY=your_key
USAJOBS_EMAIL=your_email

# Optional (works without, higher rate limit with)
THEMUSE_API_KEY=your_key
```

### Source Selection

```bash
# Enable only specific sources (default: all configured)
JOB_RING_SOURCES=jsearch,adzuna,remotive

# Default country for region-specific sources
JOB_RING_DEFAULT_COUNTRY=us

# Max results per source
JOB_RING_MAX_RESULTS_PER_SOURCE=10
```

## Claude Desktop Configuration

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "job-ring": {
      "command": "npx",
      "args": ["tsx", "/path/to/job-ring/src/server.ts"],
      "env": {
        "JSEARCH_API_KEY": "your_key",
        "ADZUNA_APP_ID": "your_id",
        "ADZUNA_APP_KEY": "your_key"
      }
    }
  }
}
```

## Development

```bash
bun run dev       # FastMCP dev server with inspector
bun run lint      # Biome + TypeScript type check
bun run test      # Run tests
bun run build     # Compile to dist/
bun run format    # Auto-fix formatting
```

## License

MIT
