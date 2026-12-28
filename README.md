# Datazone Skills

Official [Agent Skills](https://modelcontextprotocol.io/docs/2026-07-28/develop/build-with-agent-skills)
for building on [Datazone](https://datazone.co).

Skills teach your coding agent how Datazone projects actually work — file layout,
YAML schemas, validation rules, and the deploy loop — so it gets things right the
first time instead of guessing from the docs.

Works with Claude Code, Cursor, Codex, Copilot, and any agent that reads `SKILL.md`.

## Install

```bash
npx skills add datazoneco/datazone-skills
```

Or in Claude Code:

```
/plugin marketplace add datazoneco/datazone-skills
```

Or clone the skill directory into your agent's skills folder:

```bash
git clone https://github.com/datazoneco/datazone-skills
cp -r datazone-skills/skills/datazone-intelligent-app ~/.claude/skills/
```

## Available skills

| Skill | Use it for |
|---|---|
| `datazone-project-setup` | Installing the CLI, creating a profile, cloning a project, the edit-deploy-verify loop |
| `datazone-pipeline` | Writing `@transform` pipelines — inputs, outputs, materialization, the DAG |
| `datazone-intelligent-app` | Building and debugging Intelligent App dashboards — charts, filters, tabs, widgets |
| `datazone-endpoint` | Exposing a query, action, or vector search as a REST API |
| `datazone-flow` | Declarative YAML orchestration — LLM, decision, SQL, REST, action, pipeline/extract run, and Python nodes |
| `datazone-knowledge-object` | Versioned business entities — fields, primary keys, relationships, actions, metrics, semantic queries |
| `datazone-data-quality` | Data quality rulesets — custom SQL rules by row count or column value, thresholds, validation, failed rows |
| `datazone-api` | Calling the Datazone REST API — auth, filters, sorting, pagination, links |
| `datazone-settings` | Organisation admin — users, invites, roles and project roles, policies, API keys, notification channels, audit and export logs, quotas, usage analytics ("token usage last month") |
| `datazone-container` | Long-running services from a Dockerfile or image — `config.yml`, access levels, deploys, `Container(...).get_client()`, filling Empty Vectors with the `Vector` SDK |
| `datazone-studio-app` | Studio apps from plan to finished app — blueprint, starter app and components from the [registry](#studio-app-registry), design standard, data access and writes, Orion inside the app, platform limits, two check scripts |

More on the way: extracts.

## Studio app registry

The studio app kit is a [shadcn registry](https://ui.shadcn.com/docs/registry) in this repository: a starter app and
its components, one by one. The skill tells your agent when to use it; by hand:

```bash
cd studio/<alias>
npx shadcn@4.24.1 search datazoneco/datazone-skills -q kpi
npx shadcn@4.24.1 add datazoneco/datazone-skills/kpi-card
```

## Requirements

A Datazone project repository cloned locally — either with the CLI:

```bash
pip install datazone
datazone profile create      # profile name, host, API key
datazone project clone <project_id>
```

or by `git clone` on the repository URL shown on your project page.

You deploy by pushing. Datazone validates and applies your definitions on `git push` —
there is no build step. Validation is server-side and asynchronous, so check the deploy
status afterwards rather than trusting the push.

See the `datazone-project-setup` skill for the full flow.

## Docs

Full documentation: [docs.datazone.co](https://docs.datazone.co) ·
Agent-readable index: [docs.datazone.co/llms.txt](https://docs.datazone.co/llms.txt)

## Contributing

Skills live in `skills/<skill-name>/` with a `SKILL.md`, an optional `references/`
folder for detail the agent loads on demand, `examples/` for working project files, and
`assets/` for files to copy into a project as they are.

The studio app kit lives in `registry/studio-app/`, outside the skill, so agents install it instead of reading it.
After changing it, run `python3 scripts/build-registry.py` and commit `registry.json` with it. Datazone deployments
create new apps from `main`, within an hour of a merge; CI builds the starter on every pull request.

Examples are validated against Datazone's own Pydantic models — if you add one, make
sure it deploys.
