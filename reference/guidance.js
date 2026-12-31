'use strict';

// Field notes, checkpoints, worked orders and further reading.
const guideCards=[
{
  "notes": {
    "77518": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "78416": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "78417": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "78420": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "78421": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "82128": "This goes in the Stuttergun chain. A Railgun Slug is a different charge.",
    "83818": "Keep Fossilized Exotronics for job 130 if you need Control Frames. Confirm a supply before assigning the lane.",
    "83839": "Ancient Shell requires at least 0.85 non-locality. Inspect the C-Salt stack in the job preview before reserving material.",
    "83891": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "83892": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "83893": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "83894": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "83895": "Shortest beam tick multiplier among the four doped M-Lenses at the reference point. Check capacitor consumption and wear over an equal interval.",
    "83896": "Lowest volatility damage and chance among the reference doped M-Lenses. Compare useful material delivered per lens and per trip.",
    "83897": "Compare thermal damage and tick multiplier together. A shorter tick changes energy and wear events per unit time.",
    "83898": "Highest thermal damage and yield multiplier among the reference doped M-Lenses. Test the same target and batch duration before choosing by output.",
    "83899": "All three engines consume this input. No linked production or verified drop source in this snapshot. Confirm a stack or trade before budgeting an engine change.",
    "88564": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "91715": "A storage record in the catalogue. Verify access and installation. It has no production link in this snapshot.",
    "91997": "External supply gate. Verify a local stash, salvage offer or trade. No linked production path or reliable current drop location was established.",
    "95302": "Check for a working printer before salvaging the last one. The full Printer alone cannot make an Emergency Assembler.",
    "95303": "Allow one room for every pair of compatible tools. Give each ammunition or lens family its own feed. Group only tools you intend to activate together.",
    "95315": "A 12.3 m³ pocket works for small supplies. Check the largest indivisible item before treating several pockets as a hold.",
    "95316": "Keep an internal repair path on independent ships. Compare the actual repair against charge use and incoming damage. A repair cannot fix an overloaded branch.",
    "95317": "Match the lens family and bring Coolant. The beam preview can extend to 1.2 times the range attribute. Check actual extraction and wear on the same rock.",
    "95318": "The emergency unit fits in two cells. Its rated output and its unfuelled ceiling are different. Test startup after each added load.",
    "95319": "Test Leap with enough available charge and a safe stopping path. Two output links bound the booster count.",
    "95320": "Two thruster outputs in a compact drive make this a field starting point. A stationary site can omit the drive and use an Anchor.",
    "95322": "Pair the scanner with a Gravity Sensor. Test a real contact before deciding whether more detector types will help.",
    "95323": "Reserve a root position and a route through the Hatch. Confirm the link to a Nest where recovery is part of the mission.",
    "95324": "Allocate each bay to one fuel type. With two reactor families, keep both supplies separately available.",
    "95325": "Use buffers to cover short activations. Add the maintenance drain and check actual recharge between bursts before ordering more.",
    "95326": "Each Thruster spends an exterior position and an engine link. Fit and test the drive as a set before trading away room for a weapon or extractor.",
    "95486": "Start with Debris for frames, organics and three other materials. You can keep this machine while adding the full Processor.",
    "95503": "A C-Lens supply is a separate acquisition problem. Check rack, compatible Handling Room, storage, charge, coolant and rift grade before departure.",
    "95678": "Fit for sensitivity to EM signatures. Use the Thermal Detector for heat signatures. Both compete for Gravity Sensor links.",
    "95679": "Adds a weapon auto-fire option. Verify its controls, ammunition and stop conditions with the intended weapon group.",
    "95718": "Match a Directional Scanner for active scans. Count detector outputs separately from the incoming scanner port.",
    "95753": "Use compatible chemical rounds. Railgun Slug and Slug Round feed different weapons.",
    "95759": "Use on a section whose integrity needs reinforcement. Check subtree mass and load capacity independently.",
    "95763": "Reduces EM signature when powered. Check remaining thermal and gravity exposure before relying on it for scouting.",
    "95767": "Adds automatic approach. Validate braking and clearance with this hull loaded, especially on a hauler.",
    "95811": "Pair with a Launch Chute. Verify that the intended object can be loaded and deployed before using this as a heat-management tool.",
    "95988": "Use for identification. The broadcast adds signature. Consider whether the site should be advertising at all.",
    "96039": "Requires a compatible Transponder feed for the broadcast chain. Confirm the station-keeping behavior and code before using it at a private site.",
    "96055": "The industry guide describes a D-Fuel supply under suitable stellar exposure. Leave room for cargo and transfer it to a Fuel Bay.",
    "97359": "Four thruster outputs and 24 cells make this a useful intermediate upgrade. Compare loaded return time against R10 and R50 on the same route.",
    "97360": "Six outputs and 32 cells. Plan the R50 Chamber on a Printer and the engine on an Assembler. Confirm Catalytic Dust, power, fuel and exterior space first.",
    "97517": "Print the chamber here, then assemble the engine elsewhere. The Printer also unlocks advanced lenses and ammunition.",
    "97518": "The larger cap cuts the number of rock jobs in half for multiples of 50. Recipes 133 and 134 add two stack sources.",
    "98180": "A full Printer makes this chamber. Ship it to the Assembler along with the remaining engine inputs.",
    "98214": "The plate recipe produces 150 per run. Reuse leftovers across jobs. A lighter plate can change the mass of an entire section.",
    "98295": "A repair tender needs Focused Repair Charges, a Handling Room and access to its target. Verify the effective repair and reach before promising recovery.",
    "98308": "The 349.8 m³ general hold is the main freight choice here. A packed spare is 384 m³. Plan local fitting or a verified larger transfer path for replacements.",
    "98376": "Reserve Fossilized Exotronics for a Shell first if needed. Logic Dies provide another path to Control Frames.",
    "98511": "This is the production fork. It builds a Printer, Matter Processor and Nursery. Add the branch your next shipment requires.",
    "98613": "Reserve the controller output for a compatible Headlight. Evaluate the exterior slot cost alongside mining and defense.",
    "98614": "Requires exterior space and a Headlight Controller for the linked setup. Confirm orientation in the preview.",
    "98662": "Model the 260.1 m³ exchange buffer separately from general freight. Confirm operation and transfer permissions, power and a withdrawal path before stocking it.",
    "98666": "Start with recipe 298. Recipe 299 takes C-Fuel as its own input. Use the single-job preview to inspect that grade conversion.",
    "98667": "Recipe 300 is the direct manufacturing route. The official industry guide also describes stellar production from an array. Confirm exposure and cargo collection.",
    "98670": "Use at the resource site to check material quality. Validate usable distance and read the actual stack again before committing to a grade-sensitive job.",
    "98686": "The Emergency Assembler can build this gun. The full Printer makes the slugs. Obtain ammunition and budget the 2.61 MW online draw before mounting it.",
    "98687": "This goes in the Railgun chain. A Slug Round is a different charge.",
    "98692": "Reserve an accessible section port for the Docking Clamp. Confirm the face and keep a clear approach.",
    "98833": "A specialized 352.9 m³ hold works for ore traffic. A general Cargo Hold is close in nominal volume and more flexible. Verify the actual item restriction.",
    "98838": "Provide an accessible Hatch and a Command Pod link at each end of a planned Shell transfer. Confirm both permissions and destination availability.",
    "98847": "Adds thermal sensitivity through a Gravity Sensor. Check the material chain for Coolant Gel and confirm an appropriate signal in the field.",
    "98848": "Pair a Transmitter with the Network Relay. A connection or a trade lead alone does not put a lens in a rack.",
    "98849": "Budget the exterior position and connect a Relay. Verify network service at the chosen site before relying on it for trade.",
    "98871": "A cosmetic exterior choice. Reserve flight, docking and mission-critical exterior positions before spending the slot.",
    "98872": "The single booster is lighter than the twin. Count Leap links and exterior slots before ordering a pair.",
    "98873": "The twin offers the higher listed boost in the same cell count as the single. Budget mass, power, exterior room and Leap support.",
    "98996": "Feed this reactor with D-Fuel. The full Printer is not a prerequisite for every fuel route. Check available output on a hot hull.",
    "98997": "The largest listed generator requires C-Fuel and depends on its quality. Do not use the rated number as a continuous guarantee.",
    "98999": "Install a Nest where a replacement Shell should actually be available. Confirm the Command Pod link, a finished body and recovery eligibility.",
    "99014": "Look for cuttable wreckage. Ten Debris feed one run of 158. Keep the coproducts for the next stage.",
    "99020": "Check existing salvage, wreck access or a trade offer. Confirm the available count before scheduling a batch.",
    "99029": "Adds a 12.3 m³ general pocket on the exterior. It can relieve interior packing pressure at the cost of a shared exterior position.",
    "99030": "Link the Launching Hold and test clearance. Confirm what is in the hold before operating the chute.",
    "99033": "The five Shell recipes require different frames. Reserve Fossilized Exotronics for a Blank Shell before consuming all of them for Control Frames.",
    "99034": "Check the Brine grade and the 4 × 1 × 4 interior space. Non-locality has no demonstrated direct bridge to shield strength. Check the actual state before attempting fire or repair.",
    "99059": "Use a separate compatible room per lens chain. Verify the current linking feature and available ports.",
    "99060": "Pair with a dedicated Handling Room for the Crude Matter Extractor. Source a compatible C-Lens and verify its condition before departure.",
    "99061": "Groups up to two Handling Rooms. Verify which weapons will activate together and whether the power and charge pools can support the group.",
    "99200": "Stock the consumable close to the vessel that spends it. Verify actual consumption in a representative work cycle.",
    "99201": "Keep crude separate from ore and general freight. Budget 262.4 m³ per dedicated hold and confirm that different grades remain identifiable.",
    "99209": "Use with chemical rounds for the Stuttergun. Reserve the Slug Rack for Railgun Slugs.",
    "99221": "Treat the Torch as one part of a route. Verify Torchlighter, direction, destination, exposure and a recovery plan before counting the trip as possible.",
    "99222": "Pair the Torchlighter with the Cast Torch. Verify aim, range and the destination state on the actual route.",
    "99223": "A cosmetic exterior choice. Reserve flight, docking and mission-critical exterior positions before spending the slot.",
    "99224": "A cosmetic exterior choice. Reserve flight, docking and mission-critical exterior positions before spending the slot.",
    "99253": "Feeds Railgun Slugs to compatible Handling Rooms. A Slug Round belongs to the chemical ammunition family instead.",
    "99274": "Verify the service controls and current availability before allocating an exterior slot.",
    "99282": "This planner has no working producer for Shelter. Verify its equipment and permissions in person.",
    "99388": "Recovery uses a reference sample of age 85, texture 75 and band 50. Read your own tank and job preview before reserving material.",
    "99418": "Receiver for casts. Confirm the origin, destination and arrival clearance on both ends of the route.",
    "99419": "The base online term is zero. Budget the mass-dependent anchor term separately and confirm actual braking, power and holding state before leaving a facility.",
    "99420": "Link one Fire Control Unit to the tracking computer. Tracking support alone cannot establish hit chance or applied damage.",
    "99446": "Use the actual downstream density, strength, toughness and thermal checks. Making a Girder is only the first test.",
    "99464": "Prepare a temporary cast route and check the Torch supply before relying on it. An Emergency Assembler can produce the Ejector.",
    "99483": "For a shield require parity 1 and non-locality at least 0.44. Use recipe 298 and inspect both the grade and resulting quantity.",
    "99551": "Compare heat rejection with your measured temperature trend and ambient load. A warm hull may continue warming in shade.",
    "99663": "Stop here for a Torch Ejector or Railgun if ammunition is already covered. Keep it until a full Assembler can take over."
  },
  "milestones": [
    [
      "Survive",
      "Rebuild the workshop",
      [
        95302,
        95486,
        95318,
        95324,
        95325
      ],
      "Keep one working producer, a compatible fuel supply and charge to start a job."
    ],
    [
      "Survive",
      "See and protect the ship",
      [
        95322,
        95718,
        99034,
        95316
      ],
      "Check sensor links, shield state and enough room to repair after lowering it."
    ],
    [
      "Survive",
      "Close the rock loop",
      [
        95317,
        95303,
        95639,
        99200
      ],
      "Cut a sample, refine it and manufacture the next consumable."
    ],
    [
      "Expand",
      "Make room for expansion",
      [
        99663,
        98357,
        99409
      ],
      "Check a contiguous block for the next machine and subtree headroom. Reuse a suitable hull."
    ],
    [
      "Expand",
      "Reach full assembly",
      [
        98511,
        98213,
        99446
      ],
      "Complete a full Assembler job, then prove the larger machine can start."
    ],
    [
      "Expand",
      "Secure the power line",
      [
        98996,
        98667,
        99551
      ],
      "Demonstrate a restart from available fuel and measure heat under sustained load."
    ],
    [
      "Specialize",
      "Open advanced printing",
      [
        97517,
        98180,
        98687
      ],
      "Stock a chamber or a replacement round from a working Printer."
    ],
    [
      "Specialize",
      "Scale processing",
      [
        97518,
        98833,
        98670
      ],
      "Compare two production windows with the same feedstock. Count collection and output space."
    ],
    [
      "Specialize",
      "Complete the crude chain",
      [
        95503,
        99060,
        99201,
        98666,
        98997
      ],
      "Secure a C-Lens, extract a qualifying sample and keep a fuel reserve."
    ],
    [
      "Specialize",
      "Provide independent repairs",
      [
        98295,
        98325,
        95316
      ],
      "Prove both equipment and replenishment for the role you chose."
    ],
    [
      "Sustain",
      "Open an exchange",
      [
        98662,
        98848,
        98849,
        98692
      ],
      "Verify actual docking, access, delivery and withdrawal."
    ],
    [
      "Sustain",
      "Replace a Shell",
      [
        99033,
        98999,
        91969
      ],
      "Verify frame supply and the recovery destination before trusting a spare."
    ],
    [
      "Sustain",
      "Supply the next expedition",
      [
        99221,
        99222,
        99464,
        98873
      ],
      "Verify return energy, fuel and navigation."
    ],
    [
      "Sustain",
      "Pass a repeatable output test",
      [
        98511,
        97517,
        97518
      ],
      "Complete three back-to-back baskets with no missing component or power trip."
    ],
    [
      "Sustain",
      "Recover from a lost producer",
      [
        95302,
        99663,
        98511
      ],
      "Keep an independent working producer or supplier able to rebuild the lost one."
    ]
  ],
  "scenarios": {
    "starter": [
      "Starter refit",
      {
        "95322": 1,
        "95718": 1,
        "98872": 2,
        "99034": 1
      },
      {
        "routes": {
          "96697": 158,
          "96703": 158,
          "96710": 158,
          "96713": 158,
          "98376": 158
        },
        "choices": {
          "69:0": 96710,
          "301:0": 96710,
          "343:2": 96713
        }
      },
      "Use Debris coproducts together. Add five qualifying Brine and confirm the actual Silica gate. Skip equipment already working."
    ],
    "salvage": [
      "Emergency Assembler from Debris",
      {
        "99663": 1
      },
      {
        "routes": {
          "96697": 158,
          "96703": 158,
          "96710": 158,
          "96713": 158,
          "98376": 158
        },
        "choices": {
          "69:0": 96710,
          "301:0": 96710,
          "343:2": 96713
        }
      },
      "One possible route using Nickel-iron plates and girders. Compare a standard refined bill and a salvage line."
    ],
    "assembler": [
      "Outpost Assembler",
      {
        "98511": 1
      },
      {},
      "Feed a working Emergency Assembler and supply the larger machine. Install it before commissioning other heavy equipment."
    ],
    "refinery": [
      "Refinery replenishment",
      {
        "96703": 18000,
        "96710": 30000,
        "96713": 25000
      },
      {
        "mode": "ore"
      },
      "Top up Copper, Silica and Nickel-iron. Inspect raw supply and the coproducts remaining at the refinery."
    ],
    "rift": [
      "Rift fuel delivery",
      {
        "83839": 500,
        "98666": 30000,
        "99483": 5
      },
      {
        "mode": "ore"
      },
      "One crude grade feeds three products. Deliver the fuel and verify Brine and C-Salt separately."
    ],
    "patrol": [
      "Patrol replenishment",
      {
        "82128": 50,
        "98325": 4,
        "98687": 50,
        "99200": 100
      },
      {},
      "Resupply a deployed group with two ammunition families, coolant and repair charges. A single weapon cannot use every round."
    ],
    "industry": [
      "Full industrial line",
      {
        "97517": 1,
        "97518": 1,
        "98511": 1
      },
      {},
      "Build missing producers in order. A newly made facility is installed for subsequent work."
    ],
    "engine": [
      "R50 propulsion upgrade",
      {
        "97360": 1
      },
      {},
      "The full Assembler makes the engine. Its chamber needs a Printer. Secure Catalytic Dust before committing."
    ],
    "rail": [
      "Railgun and 50 slugs",
      {
        "95303": 1,
        "98686": 1,
        "98687": 50,
        "99253": 1
      },
      {},
      "A gun and its supply chain have different gates. Add charge, reactor, fuel and cooling as the hull requires."
    ],
    "shell": [
      "Replacement body line",
      {
        "91969": 1,
        "98999": 1,
        "99033": 1
      },
      {},
      "Reserve the frame source and verify the actual recovery conditions."
    ],
    "refuel": [
      "Crude chain and shield",
      {
        "98666": 20000,
        "98997": 1,
        "99034": 1
      },
      {
        "mode": "ore"
      },
      "One high-grade sample feeds multiple outputs. Recheck how non-locality, parity and tank capacity affect the batch."
    ],
    "basket": [
      "Hourly factory basket",
      {
        "83896": 2,
        "97360": 1,
        "98687": 50
      },
      {},
      "One R50, two Gravionite lenses and 50 slugs. Compare steady workloads to an hour. Secure specialist inputs outside the line."
    ]
  },
  "references": [
    [
      "Industry guide",
      "https://support.evefrontier.com/hc/en-us/articles/32878715858076-Industry-in-EVE-Frontier-From-Raw-Rock-to-Living-Infrastructure",
      "CCP, 28 Dec 2026. Cross-check for the four production stages, fuel families and approximate lens behavior."
    ],
    [
      "Digital Chemistry",
      "https://support.evefrontier.com/hc/en-us/articles/32032771946012-Digital-Chemistry-How-Materials-Shape-What-You-Build",
      "CCP, 28 Dec 2026. Schemas accept material traits. Check the projected result before manufacturing."
    ],
    [
      "Assembly construction",
      "https://support.evefrontier.com/hc/en-us/articles/32875749939100-Modular-Building-Assembly-Management-Designing-Your-Vessel",
      "CCP. Section design, material-dependent load ratings and the shared exterior limit."
    ]
  ]
}
];
if(typeof module!=='undefined')module.exports=guideCards;
