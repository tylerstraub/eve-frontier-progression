# Method and limits

[Planner](https://tylerstraub.github.io/eve-frontier-progression/) · [Playbook](PLAYBOOK.md) · [Agent guide](AGENT.md) · [Data manifest](../agent.json)

## Scope

This is an unofficial **Cycle 8** planning model. Snapshot `cycle-8-community-1` uses baseline 3873431 and a comparison against 3879321. Names follow the baseline. The snapshot is a historical reference. A later build, server-side change or different stack can change the answer.

The model covers 239 player-facing types. Of those, 192 have an output path, 38 others are required from outside production and nine are supplementary equipment or charge matches. The 196 jobs have 347 facility links, 503 slots, 1,285 candidate choices and 299 outputs. The four tiers for each of 15 roles, starter extension, milestones, fleets and schedules are original examples. They describe ways to organize an operation, with no claim to official completion criteria.

### Evidence and interpretation

| Layer | Meaning | Where to look |
| --- | --- | --- |
| Reference cards | Selected identifiers, names, capacities, job requirements and measured or calculated points for this snapshot | [Items](../reference/items.js), [jobs](../reference/jobs.js), [checks](../reference/checks.js) |
| Calculation | An explicit graph, route, grade screen, order, schedule or comparison under stated assumptions | [Model](../src/model.js), [planning code](../src/), [schema](../schema/) |
| Advice | Decisions about what to build next, why to carry spares and where to split work | [Playbook](PLAYBOOK.md), [layouts](../reference/designs.js), [recommendations](../reference/guidance.js) |
| Field checks | A player's actual inventories, fits, usable producers, power, server behavior and operating times | Verify in game before committing resources |

The reference cards summarize facts for planning. The repository holds no game assets, client code, live endpoint integrations, private pilot profiles, spawn coordinates, private research archive or complete client tables. Exact item IDs are more reliable than translated names for comparing results.

## Production graph

A product has one or more candidate jobs. Each job requires one permitted producer and one material per slot. Different slots are jointly required. Multiple outputs are coproducts. A machine enables a recipe and remains available afterward. A machine delivered to inventory needs installation before it can act as a producer.

`coverage` enumerates all 128 subsets of the seven producer types. It counts distinct outputs and jobs directly listed by those types. `supply` goes further. It starts with the allowed external types and repeatedly adds a reachable job's outputs until nothing changes. A self-referential recipe requires a seed. This is why job 299 cannot start C-Fuel production. With the emergency pair, one of the 99 direct products needs a component from a full Printer. Starting with external inputs alone leaves 98 accessible.

For one input slot, keep the alternatives. For separate slots or targets, take unions across choices, discard supersets and repeat until no minimal set changes. Removing any one member of a minimal set breaks that set. Other sets can still work. The intersection gives resources every solution needs. The algorithm returns 7,240 minimal sets across 192 products and 368 sets covering the whole range. The smallest complete sets contain 18 types. Thirteen types occur in every complete set.

The quantity, grade, price, spawn probability, location and availability of those inputs are separate questions. The stricter closure excludes partially matching grades. Seventeen products lose their paths in that calculation. A site outage first removes its final producers, then propagates lost ingredients. A carrier failure can block delivery without changing any product counts.

## Materials

A type lists the planning values needed for this model. Intake checks cover conditions that can change acceptance within the included candidate ranges. The `contained` label means the declared interval fits those checks. `overlap` means some grades can fail. Use the actual job preview to confirm a stack.

- A volume slot takes mass equal to volume multiplied by density. Mixed densities use total mass divided by total volume. The model draws stock in first-in, first-out order. Other included intake properties use the indicated minimum, maximum or weighted aggregation.
- The supplied reference points include Brine parity +1 and non-locality 0.8, C-Salt non-locality 0.9, and Crude Matter age 85, texture 75 and band 50. These are example grades. Changing an editable input grade can change eligibility and the mass required.
- **Output grades and recovery rates remain fixed at the reference points.** The model does not recompute downstream chemistry from a different input mix. The output card records an estimate for the reference blend. Use the job preview for live yield, wear, mass and equipment performance. Separate incompatible grades into different plans.
- `recover` compares the same target across one-step routes with one available machine, no inventory and no acquisition or travel time. A row includes all coproducts. Select a material the site can receive and process.

## Time and throughput

Job time is modeled as the listed seconds per run multiplied by runs, with optional handling seconds per capped job. Continuous amounts are rounded down to four decimal places, discrete items to whole units, with a small numerical tolerance. A preview floors one total lot. A schedule floors each capped job separately. Check the difference for small recovery yields.

Within a workshop the engine consumes stock, resolves missing producers if enabled, builds ingredients and reuses surplus within the same order. Refined mode buys intermediate recovery materials unless a route is pinned. Ore mode chooses among recovery jobs. The heuristic favors viable samples, available equipment, stock and rock sources before yield. A different route or input mix may be better.

Each lane is exclusive while busy. The planner splits integral runs over identical machines. It honors prerequisites and handoff time. The steady-state ceiling divides available lane time by the work per basket on the busiest service. A carrier can set that ceiling. The first order must also wait for its prerequisites.

Fleet calculations use separate inventories, reserves, permissions and installed equipment. A restricted release blocks loose stock even for local use. A carrier's capacity is a list of free general bays. An indivisible part has to fit in one bay. Local and remote times represent complete trips. Staging can combine ready inputs by route. Check actual buffers, available crew, loading, simultaneous power and collection.

`dispatch` starts once missing inputs are available. `shift` reserves specific machine lanes and carriers for each order. Later requests can use free intervals. Initial inventory is spent once. Each order keeps its own surplus. Ranking compares all priority permutations for up to four orders by feasibility, late count, total lateness, then delivery. Other source assignments and schedules could improve the result.

`commission` completes and hands over each project before starting the next. Its clock excludes resource acquisition, physical fitting, recovery and travel to deploy the new sites. The conditional schedule assumes a successful installation and permission to operate it.

## Assembly and equipment

Each layout is independent. The displayed coordinates are local cell positions. Angles use right-angle increments with X, Z, then Y rotation. An interior addition tests distinct occupied cells and can try relocating up to two direct blockers on the same section. A bounded search can miss more complicated changes. Check every joint, face, line of sight, hatch, access port and equipment link in game.

Empty mass includes the parts and modules. The root carries all branches. Each direct child is capped at 80% of the root rating in these star-shaped examples. A sensitivity screen combines independent worst endpoints that may never occur together. Cargo, damage, power, coolant, fuel, operating clearances and active effects still need a fitted check. The thermal estimate assumes a constant load. Heat input has its own units and cannot be inferred just from megawatts.

Comparisons use one declared or manufactured basis at a time. A missing value is unknown. A leader wins one metric among the selected candidates. For example, rated generation says little about a mission if its crew cannot source the matching fuel.

## Further reading

CCP's guides provide background on [industry and fuel](https://support.evefrontier.com/hc/en-us/articles/32878715858076-Industry-in-EVE-Frontier-From-Raw-Rock-to-Living-Infrastructure), [material properties and variants](https://support.evefrontier.com/hc/en-us/articles/32032771946012-Digital-Chemistry-How-Materials-Shape-What-You-Build) and [modular assembly design](https://support.evefrontier.com/hc/en-us/articles/32875749939100-Modular-Building-Assembly-Management-Designing-Your-Vessel). The exact counts, layouts and timing examples here come from this project's reference model. They have no official endorsement.
