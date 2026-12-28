# Orion inside a studio app

Three ways to use a model, by what the user needs. UI and copy rules: `design.md`.

| Need | Build | Shown in |
|---|---|---|
| ask anything about the data | a project **agent**, called through agent chat | the side panel (`OrionPanel`) |
| an explanation or brief that is there when the page opens | an **action** that gathers facts, calls a model and stores the text in an object | `OrionCard` |
| a draft someone will send (message, notice, report) | an action that returns text; the user edits it | a form in a sheet |

The user sees one name, Orion. Agent names, models and vendors do not appear in the UI.

## 1. The agent

1. Write `orion-instructions.md` in the repository. The file is created with template text; replace all of it:
   role and limits ("explains and recommends, never changes data") · codes and what they mean · each dataset, its
   grain and its important columns · which object holds the current status · how to answer the typical questions
   (which dataset, which filter) · number and date format · answer in the user's language.
2. Create the agent in the UI, or with `POST /agent/create`:

```json
{
  "name": "<App name> Assistant",
  "description": "…",
  "instructions": "<the content of orion-instructions.md>",
  "language": "en",
  "model_account": { "id": "<model account id>", "collection": "model_account" },
  "model_configurations": { "provider": "<provider>", "model": "<model>", "temperature": 0.2 },
  "project": { "id": "<project id>", "collection": "project" },
  "sources": [{ "type": "DATASET", "entity_id": "…" }, { "type": "KNOWLEDGE_OBJECT", "entity_id": "…" }],
  "tools": []
}
```

   Give it the curated datasets and the app's objects, not every raw extract. Update with `PUT /agent/update/{id}`;
   the instructions are a copy, so update the agent whenever the file changes.
3. Set `AGENT_NAME` in `lib/app.ts`. The kit's `lib/agent.ts` finds the agent by name in the project.

**Transport**, already in the kit: `POST /agent-chat/create` with `{agent: {id, collection: "agent"}}`, then
`POST /agent-chat/{chat_id}/ask` with `{content, upload_ids: []}`. The answer is a stream of JSON lines: `question`
(its id), `tool_call`, `text` (a `delta`), `status` last. Read it as a stream: nothing partial is available any other
way. `POST /agent-chat/stop-question/{question_id}` cancels. These routes are in the deployment's `openapi.json`;
check them there if a call fails.

**Context:** pass the facts on screen with the question (`ask({ question, context, label })`). The agent does not know
what the user is looking at.

## 2. Stored explanations

An object holds the text, keyed by subject and language; the action writes it only when the facts changed.

```yaml
# objects/<prefix>_insight.yml — object names are unique in the organisation, so prefix them
name: PayInsight
fields:
  - { name: insight_key, type: str, primary_key: true, mutable: false }   # "finding:F-0142|en"
  - { name: text, type: str }
  - { name: facts_hash, type: str }
  - { name: created_at, type: datetime }
```

```python
# actions/ai_explain.py
import hashlib, json, re
from datetime import datetime, timezone
from datazone.actions import Agent, KnowledgeObject, action, execute_query

SCHEMA = {"title": "Explanation", "type": "object", "required": ["text"], "properties": {"text": {"type": "string"}}}
LANGUAGES = {"en": "English", "tr": "Turkish"}         # the languages the app offers
KEY = re.compile(r"^[A-Za-z0-9|:_\-.]{1,80}$")
INSIGHT = "object_main_pay_insight_<suffix>"           # platform-limits.md → Objects in SQL
FINDING = "<alias of the finding dataset>"

def rows(sql):
    return [dict(r) for r in (getattr(execute_query(sql), "data", None) or [])]

@action
def ai_explain(subject: str, lang: str = "en", force: str = "", synced_at: str = ""):
    if not KEY.match(subject or ""):                      # it goes into SQL
        raise ValueError("invalid subject")
    lang = lang if lang in LANGUAGES else "en"
    kind, _, ident = subject.partition(":")
    if kind != "finding":
        raise ValueError("unknown subject")
    facts = rows(f"SELECT finding_id, severity, title, detail, impact FROM {FINDING} WHERE finding_id = '{ident}' LIMIT 1")
    if not facts:                                         # also what a failed query looks like
        raise ValueError(f"no facts for {subject}")
    digest = hashlib.sha1(json.dumps(facts, sort_keys=True, default=str).encode()).hexdigest()
    key = f"{subject}|{lang}"
    stored = rows(f"SELECT text, facts_hash, toString(created_at) AS created_at FROM {INSIGHT} WHERE insight_key = '{key}' LIMIT 1")
    if stored and stored[0]["facts_hash"] == digest and not force:
        return [stored[0]]

    system = ("Explain this finding to the person who has to resolve it: what is wrong, expected against actual, what to "
              "check first. Use only the facts given. At most 120 words. " + f"Write in {LANGUAGES[lang]}.")
    answer = Agent(model="<model>", model_account="<model account id>", response_format=SCHEMA).invoke(
        {"messages": [{"role": "system", "content": system}, {"role": "user", "content": json.dumps(facts, default=str)}]})
    text = (answer.get("structured_response") or {}).get("text", "").strip()
    if not text:
        raise RuntimeError("no answer from the model")
    row = {"insight_key": key, "text": text, "facts_hash": digest, "created_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S")}
    KnowledgeObject("PayInsight").batch_upsert([row])
    return [row]
```

Expose it with an action endpoint, call it with `act("explain", { subject, lang })`, show it with `useInsight` and `OrionCard`.

- **Facts come from the server, not from the browser**, so the text cannot be steered and the hash means something.
- **Compute the numbers; let the model word them.** Never ask a model to add up.
- Use plain types in the schema. Some models reject nullable unions: use `""` or `-1` for "none".
- **The first visit to a record calls the model**, later visits read the stored text. For a long list, generate the texts for the top items
  after each data run instead of on every open.
- **If the model fails, say so** in the card with a retry. A rule-based text may stand in, but then it is not teal and
  not signed Orion.
- Try the configured model once per organisation before building on it: a model listed for an account can still fail.
- Keep each call well under the 300 s limit. For many items, call item by item with progress, about three at a time.
- `structured_response` can be an object rather than a dict, depending on the version: check it on the first call.

## 3. Drafts

The same action pattern without storing. State who will read it and what must not be in it ("do not mention other
employees"). The user edits, then presses the button; the app stores the final text and who sent it. If nothing is
really sent, the button and the guide say so.
