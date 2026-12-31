'use strict';

// Public entry points. All planner calculations run locally.
const project={
  version:'1.0.0',
  site:'https://tylerstraub.github.io/eve-frontier-progression/',
  repo:'https://github.com/tylerstraub/eve-frontier-progression',
  app:'frontier-progression.html',
  pack:'frontier-progression-agents.zip'
};
project.release=project.repo+'/releases/tag/v'+project.version;
project.download=project.repo+'/releases/download/v'+project.version+'/';
project.agent=project.site+'agent.json';
project.prompt='Read '+project.agent+' and follow its guide. Use the Cycle 8 reference snapshot and cite item, job and slot IDs. Treat my anchored sites and specialist vessels separately. Identify the next useful upgrade for my mission, missing inputs, transfer bottlenecks and a fallback if a site fails. Label examples and assumptions, and flag the checks I need to make in game. Do not assume I own the example fleet.';
if(typeof module!=='undefined')module.exports=project;
