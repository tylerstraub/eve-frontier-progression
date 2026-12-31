PRAGMA foreign_keys=ON;
PRAGMA user_version=1;

CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE items (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT, family TEXT, kind TEXT,
  mass REAL, volume REAL, capacity REAL, note TEXT, reference TEXT, bounds TEXT, attributes TEXT
);
CREATE UNIQUE INDEX item_name ON items(name COLLATE NOCASE);
CREATE TABLE recipes (recipe INTEGER PRIMARY KEY, label TEXT, activity TEXT, seconds INTEGER NOT NULL);
CREATE TABLE producers (
  recipe INTEGER REFERENCES recipes, facility INTEGER REFERENCES items, max_runs INTEGER NOT NULL,
  PRIMARY KEY (recipe,facility)
);
CREATE TABLE outputs (
  recipe INTEGER REFERENCES recipes, output INTEGER, type_id INTEGER REFERENCES items,
  quantity REAL NOT NULL, estimated INTEGER NOT NULL, properties TEXT,
  PRIMARY KEY (recipe,output)
);
CREATE INDEX made_by ON outputs(type_id);
CREATE TABLE slots (
  recipe INTEGER REFERENCES recipes, slot INTEGER, type_id INTEGER REFERENCES items,
  quantity REAL, volume REAL, traits TEXT,
  CHECK ((quantity IS NULL) <> (volume IS NULL)), PRIMARY KEY (recipe,slot)
);
CREATE TABLE choices (
  recipe INTEGER, slot INTEGER, ingredient INTEGER REFERENCES items, verdict TEXT,
  PRIMARY KEY (recipe,slot,ingredient), FOREIGN KEY (recipe,slot) REFERENCES slots
);
CREATE INDEX uses_type ON choices(ingredient);
CREATE TABLE properties (prop INTEGER PRIMARY KEY,name TEXT,attribute INTEGER,aggregation TEXT);
CREATE TABLE checks (
  trait INTEGER,name TEXT,prop INTEGER REFERENCES properties,low REAL,high REAL,
  PRIMARY KEY (trait,prop)
);
CREATE TABLE comparisons (
  group_key TEXT, basis TEXT, metric TEXT, type_id INTEGER REFERENCES items,
  label TEXT, value REAL, PRIMARY KEY(group_key,basis,metric,type_id)
);
CREATE TABLE designs (
  role TEXT,level INTEGER,title TEXT,tier TEXT,stationary INTEGER,targets TEXT,screen TEXT,
  PRIMARY KEY(role,level)
);
CREATE TABLE installed (
  role TEXT,level INTEGER,section INTEGER,module INTEGER,type_id INTEGER REFERENCES items,
  anchor TEXT,angles TEXT,PRIMARY KEY(role,level,module),
  FOREIGN KEY(role,level) REFERENCES designs
);
CREATE TABLE presets (key TEXT PRIMARY KEY,network TEXT NOT NULL);
CREATE TABLE supply_sets (
  product INTEGER REFERENCES items,ordinal INTEGER,size INTEGER,sources TEXT,
  PRIMARY KEY(product,ordinal)
);
CREATE TABLE full_sets (ordinal INTEGER PRIMARY KEY,size INTEGER,sources TEXT);
CREATE TABLE essential_inputs (
  product INTEGER REFERENCES items,type_id INTEGER REFERENCES items,PRIMARY KEY(product,type_id)
);
CREATE VIEW production AS
  SELECT i.id AS type_id,i.name,r.recipe,r.label,p.facility,f.name AS facility_name,
    r.seconds,p.max_runs,o.quantity,o.estimated
  FROM outputs o JOIN items i ON i.id=o.type_id
  JOIN recipes r ON r.recipe=o.recipe JOIN producers p ON p.recipe=o.recipe
  JOIN items f ON f.id=p.facility;
CREATE VIEW dependencies AS
  SELECT o.type_id AS product,c.recipe,c.slot,c.ingredient,c.verdict,s.quantity,s.volume
  FROM choices c JOIN slots s USING(recipe,slot) JOIN outputs o USING(recipe);
