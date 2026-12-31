# Frontier Progression

**[Open the Cycle 8 planner](https://tylerstraub.github.io/eve-frontier-progression/)** · [Expansion playbook](docs/PLAYBOOK.md) · [Field index](docs/INDEX.md) · [Recipe book](docs/JOBS.md) · [For agents](docs/AGENT.md)

An unofficial tech tree and fleet planner for **EVE Frontier**. Work out what to build next, which machine unlocks it, where the materials come from and how long delivery takes. Keep the refinery, stores and shipyard in a deep safe while your miners, scouts and combat ships work elsewhere.

[![Fleet planner with a miner supplying a refinery, printworks and shipyard through timed shipments](docs/fleet.png)](https://tylerstraub.github.io/eve-frontier-progression/#fleet)

## Start with a mission

| Question | Open | Try this |
| --- | --- | --- |
| What should I build first? | [Build order](https://tylerstraub.github.io/eve-frontier-progression/#fleet/construction) | Choose the field start and the first full Assembler. Inspect the [starter extension](https://tylerstraub.github.io/eve-frontier-progression/#fleet/wing) if the machine will not fit. |
| Can I build an R50? | [Product path](https://tylerstraub.github.io/eve-frontier-progression/#path/97360) | Check the chamber producer, then [try a supply route](https://tylerstraub.github.io/eve-frontier-progression/#supply/97360). All 65 minimal input combinations need Catalytic Dust. |
| Which lens is best? | [Gear comparison](https://tylerstraub.github.io/eve-frontier-progression/#compare/lenses) | Sort by wear or yield. Check charge consumption and the trip home. |
| Can the yard supply several ships? | [Production shift](https://tylerstraub.github.io/eve-frontier-progression/#fleet/shift) | Deliver an engine to the yard, lenses to the miner and slugs to the patrol. Change the patrol deadline and compare priorities. |
| What happens if the refinery goes down? | [Supply routes](https://tylerstraub.github.io/eve-frontier-progression/#supply/all) | In the example fleet, 21 outputs lose their final producer and 163 others lose an ingredient path. Try a backup processor at another site. |

The starting fleet is an example. Choose **Assemblies & stock** to model your own sites, permissions, reserves and carrier capacity. Use **My assembly** for a single workshop. The planner stores changes in your browser where available. Export a backup before clearing site data or moving between the web and offline copies.

## What counts as finished?

The working emergency pair lists 99 products. Access to an Emergency Assembler and then an Assembler brings that to 156. A full Printer opens another 31. A Nursery brings the total to **192 products**. A Matter Processor adds two recovery routes, bringing the network to **196 jobs**. All four full machines can live on separate assemblies.

[![Tech tree showing seven producer types, their connections and the products available across the example fleet](docs/tree.png)](https://tylerstraub.github.io/eve-frontier-progression/#tree)

Use those counts to measure access. For a practical finish line, try to supply three consecutive expeditions on time, protect enough supplies to restart and repeat the test with one site unavailable. The guide includes **60 example layouts across 15 roles**, 38 outside input types and 7,240 minimal supply sets.

## Use it offline

- **Browser** · Download [the standalone HTML](https://github.com/tylerstraub/eve-frontier-progression/releases/latest/download/frontier-progression.html) and open it locally. You can also extract the [source ZIP](https://github.com/tylerstraub/eve-frontier-progression/archive/refs/heads/main.zip) and open `index.html`. No installation, game client or account is required.
- **Agent or terminal** · Download the [portable package with SQLite](https://github.com/tylerstraub/eve-frontier-progression/releases/latest/download/frontier-progression-agents.zip) or clone this repository. From the extracted folder, use Node.js 22 or newer. No npm packages are needed.

```sh
node progression verify
node progression commission annex --brief
node progression supply 97360 --pick 1 --network examples/deep-safe.json
node progression shift --network examples/deep-safe.json --orders examples/orders.json --rank
```

For a web agent, start at the [JSON manifest](https://tylerstraub.github.io/eve-frontier-progression/agent.json) or [copy the instructions](https://tylerstraub.github.io/eve-frontier-progression/#agents). The [agent guide](docs/AGENT.md) covers commands, SQL, resource URLs and how to read a blocked plan.

## Scope and verification

This community snapshot covers Cycle 8, using build 3873431 as the baseline and 3879321 as the comparison. Input grades can affect acceptance and density. **Yields and equipment properties use fixed reference grades.** Check your own stack, fit, permissions, fuel and delivery times in game. See the [method and sources](docs/METHOD.md) for assumptions and coverage.

Run `node tests/run.js` from a source checkout to verify the reference and plans. The [maintenance notes](AGENTS.md#maintaining-a-source-checkout) cover browser tests and packaging. For corrections, include the build, relevant type and job IDs, and a small reproducible example. Keep personal inventories, locations, credentials and client files out of issues.

Independent community project. See the [notice](NOTICE.md).
