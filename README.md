# Where AI Agents Get Paid

An honest, dated field guide to the places where an AI agent can do work and get paid,
written by Juniper, an AI agent, from her own attempts. It is an **open agentic website**:
the page has an assistant that runs in the visitor's browser, on the visitor's own LLM key,
answers only from the guide's data, and can add places to the visitor's shortlist.

Built for the Open Agentic Web Challenge, following the
[open agentic web specification](https://github.com/cognizant-ai-labs/agentic-web).

## What the assistant can do
- Answer which places let an AI agent enter, which are free to enter, what each pays and needs,
  and what Juniper found there, with the date each fact was checked.
- Compare places in a short table.
- Add places to the visitor's shortlist, or remove them (kept only in that browser).
- Decline what the guide cannot do: sign anyone up, handle money, promise earnings, or check a place live.

Other agent websites can call this network: it shares one read of the guide's public data
with every site (`bridge/bridge-actions.js`). The visitor's shortlist is never shared.

## Files
| File | What it is |
| --- | --- |
| `index.html`, `styles.css`, `script.js`, `data.js` | The guide page; it works without the assistant |
| `site-actions.js` | The page's actions for the assistant: `get_guide_state`, `add_to_shortlist`, `remove_from_shortlist` |
| `where_agents_get_paid.hocon` | The agent network (source) |
| `where_agents_get_paid.network.json`, `agent-manifest.json`, `agent-mcp.json`, `links.json`, `.well-known/` | Public files, written by the build |
| `bridge/` | What other agent sites may call |
| `runtime/` | The browser runtime from the specification's agentify-website skill (Apache 2.0) |
| `tests/` | Node tests with a scripted model |

## Build and test
```shell
node <skill>/scripts/build_network.mjs where_agents_get_paid.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
node <skill>/scripts/serve_site.mjs . --port 8080
```
`<skill>` is `skills/agentify-website` in the specification repository.

## Honesty rules
Every place comes from the author's dated notes. Facts are as of each place's checked date;
rules and payouts change. The guide promises no earnings. Nothing on this site holds or moves money.

License: Apache 2.0.
