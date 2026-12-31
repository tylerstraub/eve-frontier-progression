# A Cycle 8 expansion playbook

[Open the fleet](https://tylerstraub.github.io/eve-frontier-progression/#fleet) · [Build order](https://tylerstraub.github.io/eve-frontier-progression/#fleet/construction) · [Compare gear](https://tylerstraub.github.io/eve-frontier-progression/#compare) · [Search the field index](INDEX.md)

**For an industrial expansion, secure access to a full Assembler.** If a friendly yard can already run your jobs and hand back the results, start with its delivery constraints. If you already have the Assembler and need engines, lenses or ammunition, the next important facility is the full Printer. A second machine helps when a queue stays busy and its inputs and outputs can keep moving.

Use the plans here as worked examples. Every count comes from the [Cycle 8 reference model](METHOD.md). They are conditional on getting the listed inputs, a workable fit and operating permission. The fleet page starts with a hypothetical network. The separate [single workshop](https://tylerstraub.github.io/eve-frontier-progression/#planner) starts with two emergency producers.

Follow any screen link to the planner. The [field index](INDEX.md) and [recipe book](JOBS.md) also work as searchable references on GitHub.

## Pick a finish line for the work you care about

| You want to… | Stop building when you can demonstrate… |
| --- | --- |
| Mine independently | Survey, extract, bring a load home, process it, replace consumables and send the miner back out |
| Supply combat ships | Fit a compatible gun and feed, fire, cool, reload, repair and put the next shipment at the patrol's base |
| Exploit rifts | Preserve the grade of a crude sample through delivery, convert it, refill the correct bay and protect restart fuel |
| Explore deep space | Scan and return under load with a verified route, fuel reserve and repair option, while the home sites can still work |
| Run industry | Complete three identical orders on time with independent power, open output space and a known rebuild path |
| Keep a settlement alive | Recover a working Shell through the intended Nest, preserve access to stores, then rerun the test with the primary workshop unavailable |

These are suggested operating tests. The planner does not assign an official completion percentage. The **192** count measures access to distinct direct recipe outputs. Supply, usable builds, rate of delivery and recovery can all fail independently.

## 1. Reach the production fork

[Industrial progression](https://tylerstraub.github.io/eve-frontier-progression/#tree) can count direct links in either your selected fleet or the single workshop. Choose **Workshop** for the emergency-pair example. [Expansion path](https://tylerstraub.github.io/eve-frontier-progression/#fleet/roadmap) counts enabled machinery across the roster. One way to grow from a working emergency pair gives these totals.

| Add access to | New output types | Output types | Linked recipes | What changes |
| --- | ---: | ---: | ---: | --- |
| Emergency Printer and Emergency Processor | 99 | 99 | 99 | Basic gear, processing, launch of the Assembler chain |
| [Emergency Assembler](https://tylerstraub.github.io/eve-frontier-progression/#item/99663) | 19 | 118 | 118 | Full Assembler, Railgun and Torch Ejector become options |
| [Assembler](https://tylerstraub.github.io/eve-frontier-progression/#item/98511) | 38 | 156 | 156 | Anchor, D-Reactor and the three specialist machines |
| [Printer](https://tylerstraub.github.io/eve-frontier-progression/#item/97517) | 31 | 187 | 189 | Advanced chambers, ammunition and optics |
| [Matter Processor](https://tylerstraub.github.io/eve-frontier-progression/#item/97518) | 0 | 187 | 191 | Two stack routes and larger standard rock batches |
| [Nursery](https://tylerstraub.github.io/eve-frontier-progression/#item/99033) | 5 | 192 | 196 | Five Shell recipes, subject to their frame and material gates |

The order affects the gains because producer lists overlap. The final three machines are separate branches. Move the Nursery forward if replacing a body is the urgent problem. You can defer the Matter Processor while small rock batches are adequate.

The four full machines listed above are the only inclusion-minimal set covering every linked job. Swapping in the Emergency Processor still covers all output types. It loses [133](https://tylerstraub.github.io/eve-frontier-progression/#recipe/133) and [134](https://tylerstraub.github.io/eve-frontier-progression/#recipe/134). Across 17 standard rock jobs the Emergency Processor allows 25 runs per job and the full machine allows 50. Both list one second per run. A hundred runs require four starts versus two. At ten seconds per start that is 140 seconds versus 120 on one line. A second staffed lane is a different upgrade.

Keep a working fallback. A full Printer alone cannot make an Emergency Assembler. A full Assembler can. An idle machine in cargo, a fitting in an inaccessible hull and a friendly machine without authority to collect the job are three different risks.

A final machine can be available while an ingredient is out of reach. The emergency pair lists **99** direct products. With empty stores and only outside inputs, **98** have a complete type path. Psyche Inoculation also needs [Psyche Carrier](https://tylerstraub.github.io/eve-frontier-progression/#item/98206), which requires the full Printer. Check [Supply routes](https://tylerstraub.github.io/eve-frontier-progression/#supply) before setting a production goal.

### If you are starting with wreckage

1. Check your available tools and cargo in [My assembly](https://tylerstraub.github.io/eve-frontier-progression/#profile). Each template is an original example fit. In the profile, loading an example fit preserves any stock you already entered.
2. In the [factory planner](https://tylerstraub.github.io/eve-frontier-progression/#planner) choose **Starter refit**. Under its specific material choices, 190 Debris and 5 kg of qualifying Brine cover a Directional Scanner, Gravity Sensor, two Leap Boosters and a Displacement Shield. This uses recovery coproducts together. It assumes a working emergency pair, working Leap links and an appropriate installation. Remove anything you already have.
3. For a shield, require Brine parity +1 and non-locality of at least 0.44. Five kilograms of the wrong grade do not qualify. Check [job 342](https://tylerstraub.github.io/eve-frontier-progression/#recipe/342) and the actual Silica. A clear material check says nothing about the free 4 × 1 × 4 interior block.
4. **Emergency Assembler from Debris** is a separate batch. One tested route needs 730 Debris for the equipment alone. The final [job 356](https://tylerstraub.github.io/eve-frontier-progression/#recipe/356) is 300 seconds. All 13 jobs in the example take 646 seconds before collection overhead. Avoid adding two independent bills if a combined order could reuse coproducts.

### If you have no room for a full Assembler

[Build order → First full Assembler](https://tylerstraub.github.io/eve-frontier-progression/#fleet/construction) uses an operating field workshop and a miner. The [starter extension](https://tylerstraub.github.io/eve-frontier-progression/#fleet/wing) applies only to that workshop layout.

| Step | Who makes it | Where it goes in this example |
| --- | --- | --- |
| 1. Emergency Assembler | Emergency Printer | S1 at (2, 3, −3), zero rotation. The original 43 open cells fall to 27 |
| 2. Exclave Utility Section 01v11 | Emergency Printer | S0 port 4 to S2 port 1, zero roll. This section can be produced before a full Assembler exists |
| 3. Full Assembler | Emergency Assembler | S2 at (−3, 2, −4), zero rotation. The machine needs a contiguous 4 × 2 × 4 block |

Every original placement is retained. The empty reference fit has roughly 0.85 MW after modeled demand. Verify fuel, active draw, actual grade, joint clearance, loaded mass and the clamp before relying on it. A checked full Assembler at another location eliminates this project.

In the **Small outpost** example the workshop already has the Emergency Assembler and a suitable section. The refit search finds a position after moving Cargo Hold #3. Verify that the hold is empty and can be moved. That roster also illustrates a dependency worth remembering. Building the example depot's Anchor and D-Reactor in the first place requires prior full Assembler access.

## 2. Split the deep safe

Use [Build order](https://tylerstraub.github.io/eve-frontier-progression/#fleet/construction) with **Field start example → Four production sites**. The first three steps above supply the temporary Assembler. The remaining four projects use different assemblies. This example favors reaching all product families. Choose **Storage and an outpost** first if you keep running into inventory pressure.

| Separate site | Start it for | Minimum proof before leaving it running |
| --- | --- | --- |
| [Yard](https://tylerstraub.github.io/eve-frontier-progression/#builds/yard/1) | Bulky sections, equipment and final assembly | Receive plates and wiring, make a replacement machine, install a bulky output locally |
| [Printworks](https://tylerstraub.github.io/eve-frontier-progression/#builds/printworks/2) | Components, ammunition, chambers and M-Lenses | Deliver one chamber to the yard and a separate consumables order to a field vessel |
| [Refinery](https://tylerstraub.github.io/eve-frontier-progression/#builds/refinery/2) | Rock and salvage recovery | Receive a full lot, clear every coproduct, time both the job and collection |
| [Recovery site](https://tylerstraub.github.io/eve-frontier-progression/#builds/settlement/2) | Nursery and Nest | Secure the frame source and confirm recovery at the intended destination |
| [Depot](https://tylerstraub.github.io/eve-frontier-progression/#builds/storage/2) | Independent dispatch stock and protected reserves | Withdraw to the intended ship without exposing the restart stock |
| [Fuel works](https://tylerstraub.github.io/eve-frontier-progression/#builds/fuel/2) | Keep crude grades separate from general manufacturing | Run one known-grade lot, inspect all three products and deliver fuel to the correct bay |
| [Integrated factory](https://tylerstraub.github.io/eve-frontier-progression/#builds/factory/2) | Reduce expensive local handoffs | Keep processing and printing together only where timed transfers justify the shared failure risk |

Every anchored example has an Anchor, local generation, fuel storage and docking access equipment. Fixed sites omit propulsion, Leap and thrusters. Check hold state, power and braking before leaving one. A depot close to another assembly still needs a real transfer path. Do not assume a shared power budget or an automatic transfer.

The project view starts each step after the prior equipment is handed over. It spends original stock only once and sets aside extra output for inspection. Each project keeps facilities already in service until handover. Fitting, acquisition and deployment time are outside the construction clock. Opening a preset directly assumes the listed assets are already commissioned.

### Keep your own roster separate from the examples

1. Choose [Assemblies & stock](https://tylerstraub.github.io/eve-frontier-progression/#fleet/sites). Add custom sites or copy a checked single-assembly profile. **Start with my assembly** replaces the current example after confirmation. **Add from My assembly** creates an independent entry.
2. Give each site an alias and a location label. A shared label selects the local trip time. Enter online producers, free general bay sizes, actual inventory and the amount to protect. Avoid counting an installed unit again as loose stock. Enter the same ship once.
3. Turn off release or receipt to model a permission boundary. Release disabled withholds that site's loose stock from the plan, even for local use. Equipment online remains independent. Test a fully unavailable site by taking it offline.
4. In [Delivery plan](https://tylerstraub.github.io/eve-frontier-progression/#fleet/dispatch), choose where ore, crude and other purchases are staged, who carries them and where to deliver the output. Use measured round trips, including docking, loading, repositioning and return. Expand a route to assign a second staffed vessel.
5. In [Build order](https://tylerstraub.github.io/eve-frontier-progression/#fleet/construction), choose **My current roster**. Price a new facility or an identified refit. **Price in fleet** from a layout calculates its cost. **Add to fleet** assumes it is already installed. Keep the projected roster separate until each step is real.
6. Export the roster before replacing examples or changing browser profiles. Use [agent input examples](../examples/) to maintain several named plans without overwriting one another.

## 3. Choose the right vessel for the trip

| Role | First useful fit | A reason to upgrade | Check at the limit |
| --- | --- | --- | --- |
| [Miner](https://tylerstraub.github.io/eve-frontier-progression/#builds/mining/2) | Cutting Laser, Handling Room, appropriate M-Lens and Coolant | Grade analysis, a second beam or a dedicated Ore Hold | Useful material arriving per trip and per lens. Time spent waiting to unload |
| [Rift harvester](https://tylerstraub.github.io/eve-frontier-progression/#builds/rift/2) | Crude Matter Extractor, compatible room, C-Lens Rack and crude storage | Two tanks and a separate receiving works | An actual usable C-Lens. A rack or extractor does not supply one |
| [Hauler](https://tylerstraub.github.io/eve-frontier-progression/#builds/hauler/2) | General cargo, dock and return power | Larger bays when a load crosses a trip boundary | The largest indivisible item in one bay and the loaded journey time |
| [Patrol](https://tylerstraub.github.io/eve-frontier-progression/#builds/combat/2) | Weapon, correct rounds and feed, charge, cooling and repair | Add another room when reload, heat and power checks pass | Shots on target, coolant spent and time until the next resupply |
| [Deep scout](https://tylerstraub.github.io/eve-frontier-progression/#builds/explorer/2) | Scanner, Gravity Sensor, repair and return budget | Add signal-specific detectors, survey tools and casting equipment | Route, destination, stopping distance, signature and fuel after the return leg |
| [Tender](https://tylerstraub.github.io/eve-frontier-progression/#builds/support/2) | Independent propulsion, external repair tool, compatible room and charges | Second tool and spare cargo once the target can reliably accept service | Target access, shield state, repair reach and the tender's own reserve |
| [Field workshop](https://tylerstraub.github.io/eve-frontier-progression/#builds/industry/0) | Mobile emergency pair and room to expand | Work away from the home sites | Absence of the workshop must not take down the only rebuild path |
| [Expedition](https://tylerstraub.github.io/eve-frontier-progression/#builds/expedition/3) | Carry the mission-specific capabilities missing at the destination | Independent production on a long trip | All local power, material gates and the return path. A high-cost option for prolonged isolation |

Each role has four independent alternatives. The four stage names are editorial. A **Flagship** example carries additional equipment and support commitments. The safer stopping point may be the Specialist or Advanced configuration.

## 4. Pick the strongest module for a specific objective

Numbers below use the [manufactured reference blend](METHOD.md#materials) unless marked as a declaration. Select a column in [Compare gear](https://tylerstraub.github.io/eve-frontier-progression/#compare) to change the ranking. A base attribute and a manufactured point can disagree.

| Priority | Candidate | Tradeoff |
| --- | --- | --- |
| [Rated generation](https://tylerstraub.github.io/eve-frontier-progression/#compare/power) | C-Reactor ~63.61 MW, D-Reactor ~21.20 MW, Emergency Generator ~2.18 MW | Four, four and two cells. Choose the supply line you can sustain. The listed unfuelled term is 0.3 MW for each. Watch heat and restart demand |
| [Thruster links](https://tylerstraub.github.io/eve-frontier-progression/#compare/engines) | R50 has six, R25 four, R10 two | 32, 24 and 12 interior cells. Each thruster also costs exterior space. Measure loaded speed and fuel over the route |
| [Leap boost](https://tylerstraub.github.io/eve-frontier-progression/#compare/boosts) | Twin offers greater boost in the same four cells | The single is lighter. Check the two Leap outputs and the shared exterior budget |
| [Weapon preview reach](https://tylerstraub.github.io/eve-frontier-progression/#compare/weapons) | Railgun 45 km, Stuttergun 35 km | Online draw 2.61 versus 1.65 MW. Activation 30 versus 12 MJ. The Stuttergun has a shorter listed delay. Hit rate, damage application and the ammo chain decide the encounter |
| [Mining lens](https://tylerstraub.github.io/eve-frontier-progression/#compare/lenses) | Eclipsite leads thermal value and yield multiplier. Gravionite minimizes both wear terms. Radiantium has the shortest tick multiplier | Recompare at the same actual material point and on the same rock. Faster ticks change wear and charge demand |
| [Cargo](https://tylerstraub.github.io/eve-frontier-progression/#compare/storage) | General Cargo Hold 349.8 m³, Ore Hold 352.9 m³, crude hold 262.4 m³ | Dedicated holds have cargo restrictions. A spare packed Cargo Hold is 384 m³. Several smaller bays cannot take one oversized item |
| [Body volume](https://tylerstraub.github.io/eve-frontier-progression/#compare/sections) | Exclave General Section R02 has 480 interior cells | Prefer workable blocks and load margin. Compare utility sections by cells per tonne and by connector layout |

To compare feedstock, open [Compare recovery](https://tylerstraub.github.io/eve-frontier-progression/#lab). Select a material and a quantity to compare jobs, producer caps and the useful coproducts you will need to store.

### Three gates that catch upgrades

- **Engine** · [R50 path](https://tylerstraub.github.io/eve-frontier-progression/#path/97360) requires a full Printer for [the chamber](https://tylerstraub.github.io/eve-frontier-progression/#recipe/35) and an Assembler for [the engine](https://tylerstraub.github.io/eve-frontier-progression/#recipe/92). Acquire 120 Catalytic Dust before ordering. The last job alone is 1,961 seconds. All three engines have a Dust dependency. This guide has no production source for Dust. Secure it separately.
- **Weapon** · An Emergency Assembler can build the [Railgun](https://tylerstraub.github.io/eve-frontier-progression/#item/98686). [Railgun Slugs](https://tylerstraub.github.io/eve-frontier-progression/#item/98687) require the full Printer or outside supply. A Slug Round feeds a different weapon. Verify Handling Room, rack, ammo, cooling, charge and shield conditions together.
- **Fuel and recovery** · [Job 298](https://tylerstraub.github.io/eve-frontier-progression/#recipe/298) takes 30 Crude Matter per run and produces C-Fuel, C-Salt and Brine. At the example point, one run returns about 1.8272 kg Brine with parity +1 and non-locality ~0.866. Three runs cover 5 kg. Check your own sample in the in-game preview. The guide keeps output rates fixed. [299](https://tylerstraub.github.io/eve-frontier-progression/#recipe/299) consumes C-Fuel and needs a seed. [300](https://tylerstraub.github.io/eve-frontier-progression/#recipe/300) is the D-Fuel recipe. Keep fuel families separate. Protect the frame inputs for the Shell you need before turning rare salvage into Control Frames.

### Choose a supply route before you set out

On [Supply routes → R50](https://tylerstraub.github.io/eve-frontier-progression/#supply/97360), select the Deep safe example. With all outside inputs enabled, there are 65 combinations in which removing any one type breaks that particular combination. **Every combination needs Catalytic Dust.** The [first sample](../examples/adamant.json) uses 120 Dust and 522 Adamant at the reference grades. Run [job 15](https://tylerstraub.github.io/eve-frontier-progression/#recipe/15) at the refinery, ship materials to the printworks for the chamber and plate, then finish the engine at the yard. Loading the sample into the delivery planner gives **1 h 16 m 12 s** on this roster after acquisition. Check the resulting engine properties before committing a rare input.

Try **Rocks** for a mining-only supply test. It leaves paths for 155 products with all producers online. **Rocks + crude** raises that to 171. Even with all other inputs, loss of crude removes 23 paths, including the Anchor, shield and Nest. The result assumes you are making every intermediate yourself. Buying or storing Brine, for example, changes the immediate problem. Use the [delivery plan](https://tylerstraub.github.io/eve-frontier-progression/#fleet/dispatch) to account for existing goods.

The [full range](https://tylerstraub.github.io/eve-frontier-progression/#supply/all) requires at least **18 different outside types**, with 13 common to every complete combination. This is a lower bound on variety under the recipe rules. A list can require unattractive quantities or grades you have never seen. Identify the indispensable items for **your own order** before committing to an outpost.

## 5. Test the factory by delivery

The supplied [deep-safe order](../examples/deep-safe.json) requests **one R50, two Gravionite Mining Lenses and 50 Railgun Slugs**. The reference raw bill calls for 1,380 Brimstone, 68 Basalt, 172 Lampblack, 33 Floe, two Gravionite and 120 Catalytic Dust. The last two are acquisition gates. All six are staged before the delivery clock. The example uses zero extra machine handling, 45 seconds per local trip and ten minutes per remote trip.

| Same order | First delivery | Freight work | Trips | Workload ceiling |
| --- | ---: | ---: | ---: | ---: |
| Deep safe, separate handoffs | 2 h 01 m 35 s | 1 h 45 m 45 s | 30 | 0.57 orders/h |
| Deep safe, staged inputs | 1 h 24 m 08 s | 35 m 45 s | 23 | 1.68 orders/h |
| [Second crew](../examples/two-crews.json), staged, empty-stock repeat | 1 h 23 m 23 s | 35 m 45 s across both vessels | 23 | 2.45 orders/h |

Staging the ready ore reduces the miner-to-refinery transfer count from nine to two. Check that the refinery can actually accept the parcels. The next pressure point is the 15 refinery-to-printworks transfers. A separate crew on that route can overlap work, though the first shipment arrives just 45 seconds sooner. Adding one more machine or one general hold saves zero seconds on this example. Cutting the local trip default to 22 seconds saves 140 seconds. Moving the processor lanes to the printworks saves 93 seconds under the same assumptions and changes the risk of losing a site.

The same order has 214 minimal combinations of external types. Only Gravionite and Catalytic Dust are present in all of them. One four-type route uses two Gravionite, 120 Dust, 2,657 Bitumen and 169 Adamant. It takes **1 h 54 m 10 s** and 29 trips in this model. That is useful if the two rocks are nearby, even though the six-type basket is quicker after collection. Compare total expedition time and output properties too.

For comparison, [a single shared shop](../examples/mixed-site.json) with one of each full machine and the same raw order schedules 4,253 seconds to first completion. Its full Printer handles 3,069 seconds of work, the Assembler 1,961 and the Matter Processor 1,653. The busiest lane bounds repeats at 1.17 orders/h. These figures assume overlapping queues, uninterrupted inputs and clear output space. **First delivery and long-run capacity answer different questions.** A ceiling above one order per hour does not promise a cold start inside an hour.

### Serve several ships during the same shift

A basket delivered to the shipyard leaves the field crews waiting for their equipment. Open [Production shift](https://tylerstraub.github.io/eve-frontier-progression/#fleet/shift) with the default deep safe. **Yard + miner + patrol** makes the same three products as independent orders and delivers them to their actual receivers. Priorities reserve inventory and equipment. Later orders can fill idle intervals. Use **Compare priorities** to see every ordering of up to four requests.

| Priority | Engine at yard | Lenses at miner | Slugs at patrol | All delivered |
| --- | ---: | ---: | ---: | ---: |
| Yard → miner → patrol | 1 h 23 m 20 s | 1 h 00 m 39 s | 1 h 34 m 01 s | 1 h 34 m 01 s |
| Yard → patrol → miner | 1 h 23 m 20 s | 1 h 31 m 01 s | 1 h 04 m 33 s | 1 h 31 m 01 s |
| Patrol → yard → miner | 1 h 55 m 12 s | 1 h 35 m 15 s | 33 m 22 s | 1 h 55 m 12 s |

If the patrol needs ammunition in 40 minutes, set its deadline to **2,400 seconds** and compare again. The fastest overall sequence misses that deadline. In this model the third row is the quickest finish among sequences that resupply the patrol in time. A different crew can collect the other inputs while the carrier is busy only if those inputs are already available by the relevant start time.

The first row uses 21 trips and 50 machine jobs. Making and delivering those orders one at a time would take 2 h 24 m 45 s. Separate batches consume one extra Brimstone in total because each order sets aside its surplus. The machines and freight vessel work independently. Loading time, operator availability, travel and buffering still need a real test.

To schedule your own receivers, prepare a basket and destination in [Delivery plan](https://tylerstraub.github.io/eve-frontier-progression/#fleet/dispatch). In Production shift clear the example, append the current order, then repeat for the other ships. Adjust quantities, earliest starts and deadlines on each row. **3 × current order** tests three overlapping copies. For the combined factory basket that gives 3 h 18 m 13 s to the third delivery on the original roster. Compare the timeline with the hourly workload ceiling before buying another machine. **Export shift** saves the queue and fleet together.

## 6. Stop expanding when loss is survivable

On [Expansion path](https://tylerstraub.github.io/eve-frontier-progression/#fleet/roadmap), test loss of the active hauler, yard, refinery and recovery site. These are the results for the default deep safe. The last count includes every lost ingredient path from empty stores with all outside types obtainable.

| Disabled site | Final products lost directly | Total lost from raw inputs | First response |
| --- | ---: | ---: | --- |
| Refinery | 21 | 184 | Maintain a separate powered Emergency Processor and enough space to unload it |
| Yard | 57 | 58 | Keep a second Assembler accessible or retain the means to rebuild one |
| Recovery | 5 | 5 | Protect the Nursery, its feedstock and access to the intended Nest |
| Hauler | 0 | 0 | The order still fails. Assign another operator and a carrier that fits the cargo |

**The first backup worth testing here is processing.** Losing the only refinery leaves eight types with a path from raw supplies. One Emergency Processor elsewhere restores the other 184 type paths, with smaller job caps and two fewer routes than the full machine. Confirm that transfers, energy and free space still support the work. The resilient example protects processing through an independent workshop, while the single recovery site remains exposed.

Keep an independently reachable restart cache, a spare route and enough protected fuel to recover. Time three identical orders and record the actual blocker on each. Add storage when collection stalls, add a carrier or shorten a route when goods wait, and add a line when its queue stays full under steady supply. If the desired missions keep running through the loss test, the operation has reached a useful stopping point.

[Review assumptions and sources](METHOD.md) · [Open all products, modules and recipes](INDEX.md) · [Run the same questions as an agent](AGENT.md)
