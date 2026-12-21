import { NodeIO } from '@gltf-transform/core';
import fs from 'fs';
const dir = process.argv[2];
const org = JSON.parse(fs.readFileSync(dir + '/Corpus.Web/Data/organs.json', 'utf8')).organlar;
const io = new NodeIO();
for (const o of org) {
  const doc = await io.read(dir + '/' + o.model);
  const names = new Set(doc.getRoot().listNodes().map((n) => n.getName()).concat(doc.getRoot().listMeshes().map((m) => m.getName())));
  const missing = o.parcalar.filter((p) => !names.has(p.key)).map((p) => p.key);
  console.log(o.id, 'parts', o.parcalar.length, 'missing', missing);
}
