# Agent guide

**[Manifest](https://tylerstraub.github.io/eve-frontier-progression/agent.json)** · [Machine-readable files](../agent/) · [Input schema](../schema/inputs.json) · [Method](METHOD.md) · [Examples](../examples/)

Frontier Progression answers Cycle 8 questions about producer access, supply dependencies, equipment, fitting and shipping. The public snapshot is `cycle-8-community-1`. It cannot see a player's fleet. An example roster is a hypothesis.

## Hand this to an agent

> Read https://tylerstraub.github.io/eve-frontier-progression/agent.json and its agent guide. Use the Cycle 8 reference snapshot. Treat my anchored sites and specialist ships separately. Given my objective and any roster I supply, identify the next useful upgrade, the exact missing inputs, a delivery bottleneck and a backup plan. Name the comparison metric, grade assumptions and any checks I must perform in game. Cite type, recipe and slot IDs. Label example fleets and never assume I own them.

## Read the web reference

Fetch the manifest first. Use the absolute URLs in `resources`. The JSON files are static and need no browser session or credentials. Check `schema`, `cycle`, `snapshot` and `version` before joining resources. Each SHA-256 digest covers the uncompressed UTF-8 response body. If a file fails to match, fetch one consistent release before using it.

| Resource | Read this part | Use it for |
| --- | --- | --- |
| [Items](../agent/items.json) | `items["97360"]` | Names, category, uses, producers, equipment and reference properties |
| [Recipes](../agent/recipes.json) | `recipes["92"]` | Slots, quantities, limits, outputs and seconds per run |
| [Graph](../agent/graph.json) | `nodes` and `edges` | Paths. Keys use `item:97360` and `recipe:92` to disambiguate IDs |
| [Guide](../agent/guide.json) | `comparisons`, `metrics`, `properties`, `traits` | Comparison values, intake checks, milestones, example orders and player advice |
| [Layouts](../agent/layouts.json) | `designs`, `annex`, `sections`, `networks` | Four stages per role, placement, budgets and four synthetic example networks |
| [Supply](../agent/supply.json) | `products["97360"]` and `full` | Inclusion-minimal outside input lists. The intersection for one product gives indispensable types |

Route edges point **from dependency to consumer**. Select one producer for a job and one candidate for every required slot. One run can deliver several outputs. Joining every input edge as a requirement will overstate the bill. A cyclic path needs a starting supply. An ingredient marked `overlap` needs an actual grade check. A `contained` type passes the modeled interval test.

A recipe's `facilities` map gives producer ID to run cap per job. An input has either `quantity` or `volume`, in m³. Use kg for continuous types and units for discrete types. Multiply volume by density, property 4, to calculate mass. Estimated output rates use the reference grade. The planner rounds by job. Exact batch splits and shared inventory are easier to evaluate with the CLI.

## Run a calculation locally

Download the [agent package](https://github.com/tylerstraub/eve-frontier-progression/releases/latest/download/frontier-progression-agents.zip) and extract it, or clone the repository. Start in the folder containing `progression`. The CLI needs Node.js 22 or newer and no third-party packages.

```sh
node progression status
node progression verify
node progression help
node progression search R50
node progression item 97360
node progression gates 97360
```

Every successful data command writes one JSON object with `schema`, `cycle`, `evidence` and `result`. Add `--compact` for one line. Help is plain text. Invalid arguments and input errors produce JSON on stderr and a nonzero exit. A plan that encounters an actual obstacle still returns data. Inspect nested plans as well as the top level.

| Result | Interpretation |
| --- | --- |
| `blocked` | Resolve the listed errors or issues before using times or counts. A partial schedule can exist. |
| `supply needed` | The estimate assumes missing inputs arrive on time. Check `external` or `arrivals`. |
| `conditional` | The declared inputs suffice under the model. Check the actual grades, fit, power and access. |

For the R50, type 97360, job 92 uses the Assembler. Its chamber, type 98180, needs job 35 on a full Printer. The final producer alone misses that gate. Compare the actual delivery path with the alternatives below.

```sh
node progression supply 97360 --network examples/deep-safe.json --pick 1
node progression trace 97360 --network examples/deep-safe.json --config examples/adamant.json
node progression dispatch --network examples/deep-safe.json --config examples/adamant.json
node progression supply 97360 --without 83899
```

There are 65 minimal input sets with every producer. Their one common type is Catalytic Dust, 83899. The first example uses 120 Dust and 522 Adamant. The 4,572-second delivery estimate on the deep-safe roster starts after acquisition. An agent should flag Dust supply before recommending another machine. `--pick` is one-based. `supply` tests type reachability. The example is one quantity calculation with fixed grades.

## Plan a distributed fleet

Start with [deep-safe.json](../examples/deep-safe.json), [field.json](../examples/field.json) or [two-crews.json](../examples/two-crews.json). The default deep safe has six anchored sites and five mobile vessels. Use a separate `id` for each assembly. Keep private site names and coordinates out of shared copies.

```sh
node progression networks
node progression roster --network examples/deep-safe.json
node progression coverage --network examples/deep-safe.json
node progression dispatch --network examples/deep-safe.json
node progression expand --network examples/deep-safe.json --hours 1
node progression supply --network examples/deep-safe.json --order
node progression shift --network examples/deep-safe.json --orders examples/orders.json --rank
```

- `roster` resolves online producers and direct loss exposure. `supply` also checks downstream material loss. `--order` selects the saved basket. `--all` targets all products. Use `--only 83899,97940` or `--without 83899` to vary outside access.
- `dispatch.result.first` uses declared stock. `repeat` clears loose stock for a fresh run. Check each plan's `status`, `errors`, `issues`, `arrivals`, `delivery`, `comparison.trips`, `ceiling` and `bottleneck`. The example basket delivers in 5,048 seconds over 23 trips. The empty-stock repeat ceiling is about 1.68 orders per hour.
- `expand` compares changes holding the order constant. Verify any extra crew, route, lane or carrier in game before counting its benefit.
- `shift` schedules up to 24 orders on the same fleet. [orders.json](../examples/orders.json) splits equipment between the yard, miner and patrol. `release` and `due` are seconds from the start. `--rank` compares all permutations of up to four orders. Priority numbers start at one. The original order takes 5,641 seconds, the fastest without deadlines takes 5,461. Delivery, late orders and trips are distinct metrics.
- To test three copies, use `node progression shift --network examples/deep-safe.json --count 3 --interval 0`. Initial stock is spent only once. Surplus stays with that order.

### Network fields

| Field | Meaning |
| --- | --- |
| `sites` | One to 64 records. Specify `id`, `name`, `role`, `level`, `zone`, `online`, `send` and `receive`. Use distinct aliases, never coordinates. |
| `facilities`, `fitted`, `bays` | Usable producer counts, installed types, and separate free general hold sizes in m³. A `custom` site requires facilities and bays. Use `stationary` to identify an anchored site. |
| `stock`, `reserve` | Loose goods at one site, with a protected portion. Reserve cannot exceed stock. Exclude installed equipment from stock. |
| `carrier`, `source`, `ore`, `crude`, `destination` | Site IDs for transport, staging and receipt. An anchored site cannot haul. |
| `localSeconds`, `remoteSeconds`, `staged` | Round trip assumptions. Matching zone labels use local times. Staging groups ready feedstock by route. |
| `blocked`, `assign`, `haulers`, `tripSeconds` | Directed blocked pairs, job-to-site pins and overrides keyed by `from>to` for carrier or duration. |

Use the [JSON Schema](../schema/inputs.json) for shape checks. The CLI validates IDs, quantities, grade ranges and cross-site references. Keep stock and installed producers on the sites when using `--network`. Set per-order routing and material choices in `config`. For a fleet export, pass the whole file with `--network`.

## Price a construction sequence

```sh
node progression commission annex --from field --brief
node progression commission shops --from field --brief
node progression commission design --role mining --level 2 --network examples/deep-safe.json
node progression upgrade miner --network examples/deep-safe.json
node progression build yard --level 2
node progression missing industry --level 2 --template 101
node progression fit 99034 --template 101
```

`commission` resolves prerequisite machines and hands each project over before starting the next. Use `--refit SITE` with `commission design` for an existing assembly. `--brief` omits detailed schedules and layouts. Inspect `complete`, `issues`, `steps`, `external` and `productsAfter`. The field workshop example adds an Emergency Assembler, an extension section, then the full Assembler. Deployment time and field approval of the fit are separate.

`templates` lists original example fits numbered 100 to 159. `designs` lists role keys and levels 0 through 3. `missing` counts reusable types. `fit` screens interior positions for one addition and can try moving up to two existing modules. A clean screen still needs an actual fitting preview.

## Compare one workshop or item

```sh
node progression coverage --owned 95302,95486
node progression unlocks 97517 --owned 95302,95486,99663,98511
node progression recipe 342
node progression preview 342 --config examples/shield.json
node progression recover 96710 --quantity 1000
node progression plan --scenario starter --profile examples/starter.json
node progression factory --config examples/mixed-site.json --hours 1
node progression compare lenses --sort p214 --direction min
node progression compare power --sort a11 --basis blend
node progression thermal --config examples/heat.json
```

Use `groups`, `scenarios`, `guide`, `manual` and `schema` for discovery. `item` gives one record. `catalogue` returns the complete runtime model. `graph` gives the static directed graph. `trace` returns only one selected plan. `sources` gives production and sourcing notes. `property` and `trait` look up modeled fields and grade checks by numeric ID.

In a workshop plan, `targets`, `stock` and `facilities` map type IDs to counts. `mode` defaults to `refined`. Use `--ore` for primary recovery. `routes` maps a type to a job or zero for outside supply. `choices` maps `job:slot` to an input ID. `producers` maps jobs to facility types. `overhead` adds seconds per capped job. `bootstrap` permits construction of missing machines and `install` controls installation of requested machines. Disable both to model a fixed set of working producers.

`points` maps a type to property IDs and values. Only keys in that type's `input` map are editable. A supplied grade can fail the intake check or change a volume draw. Recovery rates and resulting gear stay at the reference grade. `basis=base` uses declared comparison values and `basis=blend` uses the manufactured reference. A missing metric remains unknown.

## Query SQLite

The portable package includes `progression.sqlite` in its root. A source checkout can rebuild it under `dist/` using `python3 tools/releases.py`. Open it read-only. [Schema](../schema/reference.sql)

```sql
SELECT name, recipe, facility_name, seconds, max_runs
FROM production WHERE type_id IN (97360,98180,98687)
ORDER BY type_id, recipe, facility;

SELECT recipe, slot, ingredient, i.name, verdict
FROM dependencies JOIN items i ON i.id=ingredient
WHERE product=99034 ORDER BY recipe, slot, ingredient;

SELECT i.name, c.value, c.label
FROM comparisons c JOIN items i ON i.id=c.type_id
WHERE group_key='lenses' AND basis='blend' AND metric='p214'
ORDER BY c.value;

SELECT s.product, i.name
FROM essential_inputs s JOIN items i ON i.id=s.type_id
WHERE s.product=97360;

SELECT role, level, section, module, anchor, angles
FROM installed WHERE type_id=98511 AND role='yard';
```

When reporting, state the user's mission, the limiting step, the smallest useful change, conditional inputs, first delivery and what would break if the key site were lost. End with the field check that could change the decision.
