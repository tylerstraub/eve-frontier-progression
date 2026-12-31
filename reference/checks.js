'use strict';

// Only grade checks that can change acceptance within the candidate ranges are needed here.
const gradeChecks=[
  {"trait":42,"name":"Semiconduction","bounds":{"11":[1.9,3.2]}},
  {"trait":44,"name":"Optical","bounds":{"7":[1400,3900],"11":[3,9]}},
  {"trait":52,"name":"Glass Formation","bounds":{"7":[1400,2100]}},
  {"trait":56,"name":"Fluidity","bounds":{"82":[61.599998474121094,295]}},
  {"trait":58,"name":"Heat And Wear Resistance","bounds":{"7":[1825,3900],"8":[8,30]}},
  {"trait":59,"name":"Melt Resistance","bounds":{"7":[1950,3900]}},
  {"trait":60,"name":"Melt Containment","bounds":{"7":[1825,2500],"19":[0.5499999523162842,10]}},
  {"trait":61,"name":"Thermal Buffering","bounds":{"9":[1.28,2.6032001972198486]}},
  {"trait":64,"name":"High Temperature Refractory","bounds":{"7":[1825,3900]}},
  {"trait":65,"name":"Very High Temperature Refractory","bounds":{"7":[2100,3900]}},
  {"trait":67,"name":"Hot Pressure Strength","bounds":{"19":[0.5499999523162842,9]}},
  {"trait":78,"name":"Photoconduction","bounds":{"11":[2,3.2]}},
  {"trait":79,"name":"Dense Stiffness","bounds":{"4":[4500,18733.80078125]}},
  {"trait":82,"name":"Optical Transmission","bounds":{"7":[1400,3003],"11":[3,9]}},
  {"trait":83,"name":"Light Amplification","bounds":{"7":[1400,2500],"11":[4.95,9]}},
  {"trait":84,"name":"Heat Sinking","bounds":{"9":[1.28,2.6032001972198486]}},
  {"trait":86,"name":"Catalysis","bounds":{"14":[0.31,0.8825000524520874]}},
  {"trait":122,"name":"Resonance","bounds":{"19":[0.5499999523162842,8.05],"80":[0.99,1]}},
  {"trait":140,"name":"Radome","bounds":{"10":[-12,-5],"11":[4,9]}},
  {"trait":156,"name":"Electrolysis","bounds":{"137":[4.5,16]}},
  {"trait":180,"name":"Capacitor Dielectric","bounds":{"10":[-12,-5],"11":[4,9]}},
  {"trait":183,"name":"Stiff Skin","bounds":{"4":[3200,4000]}},
  {"trait":185,"name":"Solar Absorption","bounds":{"83":[0.8,0.9750000238418579]}},
  {"trait":201,"name":"Thermal Insulation","bounds":{"9":[0.2,0.7]}},
  {"trait":207,"name":"Solid","bounds":{"12":[0.12,0.95],"82":[295,3900]}},
  {"trait":209,"name":"Entanglement","bounds":{"258":[0.44,1]}},
  {"trait":210,"name":"Adhesion","bounds":{"232":[0.01,0.029650000855326653]}},
  {"trait":212,"name":"Quick Signal","bounds":{"15":[0.6,1]}},
  {"trait":213,"name":"Heat Capacity","bounds":{"5":[3500,4182]}},
  {"trait":214,"name":"Deep Entanglement","bounds":{"258":[0.85,1]}},
  {"trait":218,"name":"Nonlocal Coherence","bounds":{"230":[1,1],"258":[0.44,1]}}
];
if(typeof module!=='undefined')module.exports=gradeChecks;
