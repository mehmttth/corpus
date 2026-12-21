// Latince anatomi sözcüklerini veri setindeki karşılığına çevirir: "arteria femoralis" -> "artery femoral".
// Veri seti adları İngilizcedir; Latince ad ise çekimlidir (femoralis, femorale). Sözcük sırası önemsizdir.

// Yapının türünü söyleyen sözcükler: aramayı o gruba daraltır, adda geçmesi şart değildir
const TUR = {
  musculus: ['muscle', 'kas'], musculi: ['muscle', 'kas'], arteria: ['artery', 'arter'], arteriae: ['artery', 'arter'], truncus: ['trunk', 'arter'],
  vena: ['vein', 'ven'], venae: ['vein', 'ven'], nervus: ['nerve', 'sinir'], nervi: ['nerve', 'sinir'], os: ['bone', 'kemik'], ossa: ['bone', 'kemik'],
};

const satir = (s) => Object.fromEntries(s.trim().split(/\s*,\s*/).map((x) => { const [la, en] = x.split(':'); return [la, en]; }));
const SOZLUK = satir(`
  clavicula:clavicle, costa:rib, costae:rib, vertebrae:vertebra, dens:tooth, dentes:tooth, coxae:hip, calcaneum:calcaneus,
  mandibula:mandible, hyoideum:hyoid, occipitale:occipital, zygomaticum:zygomatic, palatinum:palatine, nasale:nasal,
  scaphoideum:scaphoid, lunatum:lunate, triquetrum:triquetral, pisiforme:pisiform, capitatum:capitate, hamatum:hamate,
  cuboideum:cuboid, naviculare:navicular, cuneiforme:cuneiform, metacarpi:metacarpal, metatarsi:metatarsal, sesamoideum:sesamoid,
  incisivus:incisor, caninus:canine, praemolaris:premolar, premolaris:premolar, molaris:molar, digitus:finger, digiti:finger,
  discus:disk, processus:process, cartilago:cartilage, ligamentum:ligament, tendo:tendon, membrana:membrane, capsula:capsule,
  ramus:branch, rami:branch, arcus:arch, pars:part, lobus:lobe, lobulus:lobule, valva:valve, valvula:valve, cuspis:cusp,
  ventriculus:ventricle, papillaris:papillary, ductus:duct, glandula:gland, bronchus:bronchus, arbor:tree, segmentum:segment,
  communis:common, propria:proper, proprius:proper, longa:long, brevia:short, magna:great, magnum:great, parva:small, profunda:deep, profundus:deep,
  superficialis:superficial, dorsalis:dorsal, lateralis:lateral, medialis:medial, media:middle, medium:middle, medius:middle,
  interna:internal, internum:internal, internus:internal, externa:external, externum:external, externus:external,
  ascendens:ascending, descendens:descending, communicans:communicating, perforans:perforating, recurrens:recurrent, circumflexa:circumflex,
  obliqua:oblique, obliquus:oblique, transversa:transverse, transversum:transverse, centralis:central, accessorius:accessory,
  lumbalis:lumbar, lumbales:lumbar, thoracica:thoracic, thoracicus:thoracic, coronaria:coronary, coeliacus:celiac, coeliaca:celiac, celiacus:celiac,
  lienalis:splenic, splenica:splenic, caecalis:cecal, coecalis:cecal, peronaea:fibular, peronea:fibular, saphena:saphenous, portae:portal,
  subclavia:subclavian, basilaris:basilar, pontis:pontine, cerebri:cerebral, cerebelli:cerebellar, interossea:interosseous, interosseus:interosseous,
  callosomarginalis:callosomarginal, colica:colic, ilium:hip, ischium:hip, pubis:hip, genus:genicular, oculi:eyeball, bulbus:eyeball,
  palpebra:eyelid, auris:ear, lingua:tongue, oesophagus:esophagus, appendix:appendix, ren:kidney, testis:testis, prostata:prostate,
  hypophysis:pituitary, epiphysis:pineal, suprarenalis:suprarenal, deferens:deferent, urinaria:urinary, vesicula:vesicle, vesica:bladder, fellea:gallbladder,
  caudatus:caudate, chiasma:chiasm, tractus:tract, pedunculus:peduncle, aquaeductus:aqueduct, commissura:commissure, hemispherium:hemisphere,
  tertius:third, carotis:carotid,
  primus:first, prima:first, primum:first, secundus:second, secunda:second, secundum:second, tertia:third, tertium:third,
  quartus:fourth, quarta:fourth, quartum:fourth, quintus:fifth, quinta:fifth, quintum:fifth, sexta:sixth, sextus:sixth, septima:seventh, septimus:seventh,
  octava:eighth, octavus:eighth, nona:ninth, nonus:ninth, decima:tenth, decimus:tenth, undecima:eleventh, duodecima:twelfth,
  i:first, ii:second, iii:third, iv:fourth, v:fifth, vi:sixth, vii:seventh, viii:eighth, ix:ninth, x:tenth, xi:eleventh, xii:twelfth
`);

// Sık çekim ekleri: femoralis -> femoral, optica -> optic, deltoideus -> deltoid, anterius -> anterior
const EKLER = [
  [/oide(us|a|um|i|ae)$/, 'oid'], [/(al|ar)(is|e|es|ia)$/, '$1'], [/ic(us|a|um|i|ae)$/, 'ic'],
  [/iu[sm]$/, 'ior'], [/e(us|a|um)$/, 'eal'], [/an(us|a|um)$/, 'an'], [/at(us|a|um)$/, 'ate'],
];

/** Sözcüğün veri setindeki olası karşılıkları (kendisi hariç) ve varsa söylediği yapı türü. */
export function latinSozcuk(w) {
  if (TUR[w]) return { karsilik: [TUR[w][0]], grup: TUR[w][1] };
  const karsilik = [];
  if (Object.hasOwn(SOZLUK, w)) karsilik.push(SOZLUK[w]);
  if (w.length >= 6) for (const [rx, yeni] of EKLER) if (rx.test(w)) { karsilik.push(w.replace(rx, yeni)); break; }
  return { karsilik: [...new Set(karsilik)].filter((k) => k !== w), grup: null };
}
