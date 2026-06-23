// Pulls candidate authors from Wikidata: people with an English Wikiquote page
// and an academic occupation, ranked by notability (sitelink count). Writes
// scripts/candidates.json for build-categories.mjs to validate & categorize.
//   node scripts/fetch-candidates.mjs
import { writeFileSync } from "node:fs";

const SPARQL = "https://query.wikidata.org/sparql";

// occupation QIDs per category (deliberately NOT the generic "writer" Q36180,
// to keep the literary set from filling up with bloggers/journalists/etc.)
const OCC = {
  philosophy: ["Q4964182"], // philosopher
  literature: ["Q49757", "Q6625963", "Q214917", "Q11774202", "Q12144794"], // poet, novelist, playwright, essayist, writer-of-aphorisms
  science: [
    "Q169470", "Q170790", "Q864503", "Q593644", "Q11063",
    "Q82594", "Q212980", "Q18805", "Q39631", "Q205375",
  ], // physicist, mathematician, biologist, chemist, astronomer, computer scientist, psychologist, naturalist, physician, inventor
};
const CAP = { philosophy: 220, literature: 240, science: 240 };

async function query(occs, limit) {
  const values = occs.map((q) => `wd:${q}`).join(" ");
  const q = `SELECT ?title (MAX(?lc) AS ?links) WHERE {
    VALUES ?occ { ${values} }
    ?item wdt:P106 ?occ .
    ?article schema:about ?item ; schema:isPartOf <https://en.wikiquote.org/> ; schema:name ?title .
    ?item wikibase:sitelinks ?lc .
  } GROUP BY ?title ORDER BY DESC(?links) LIMIT ${limit}`;
  const url = `${SPARQL}?format=json&query=${encodeURIComponent(q)}`;
  const r = await fetch(url, {
    headers: { "User-Agent": "QuoterApp/1.0 (build script; contact: local)", Accept: "application/sparql-results+json" },
  });
  if (!r.ok) throw new Error(`SPARQL ${r.status}`);
  const j = await r.json();
  return j.results.bindings.map((b) => b.title.value);
}

const out = {};
for (const [cat, occs] of Object.entries(OCC)) {
  out[cat] = await query(occs, CAP[cat]);
  console.log(`${cat}: ${out[cat].length}`);
  await new Promise((r) => setTimeout(r, 1500));
}

writeFileSync(new URL("./candidates.json", import.meta.url), JSON.stringify(out, null, 0));
console.log("Wrote scripts/candidates.json");
