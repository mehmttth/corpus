// Ek kaynaktan gelen yapıların Türkçe adları, kaynağın Latincesindeki düzeltmeler ve halk arasındaki adlar.
// Anahtar: kaynaktaki İngilizce ad (yönsüz, parantezsiz, "muscle" ve "(VII)" gibi ekler atılmış, küçük harf).
export const sade = (en) => en.replace(/^\((.*)\)$/, '$1').replace(/ \([IVX]+\)$/, '').replace(/'$/, '').replace(/^Bucinator\b/, 'Buccinator')
  .replace(/^(Temporalis|Frontalis|Occipitalis|Temporoparietalis|Mentalis|Nasalis|Orbicularis oris|Procerus|Risorius|Zygomaticus (?:major|minor)|Medial pterygoid) muscle$/, '$1');

const tablo = (s) => Object.fromEntries(s.trim().split('\n').map((x) => x.split('|').map((y) => y.trim())));
export const TR = tablo(`
deep part of masseter|Çiğneme kası (masseter) derin parçası
superficial part of masseter|Çiğneme kası (masseter) yüzeyel parçası
inferior head of lateral pterygoid muscle|Dış pterygoid kas alt başı
superior head of lateral pterygoid muscle|Dış pterygoid kas üst başı
medial pterygoid|İç pterygoid kas
temporalis|Şakak kası
epicranial aponeurosis|Kafa derisi altı kiriş zarı
frontalis|Alın kası
occipitalis|Art kafa kası
temporoparietalis|Temporoparietal kas
buccinator|Yanak kası
corrugator supercilii|Kaş çatma kası
depressor anguli oris|Ağız köşesini indiren kas
depressor labii inferioris|Alt dudağı indiren kas
depressor septi nasi|Burun bölmesini indiren kas
levator anguli oris|Ağız köşesini kaldıran kas
levator labii superioris|Üst dudağı kaldıran kas
levator nasolabialis|Üst dudak ve burun kanadını kaldıran kas
mentalis|Çene ucu kası
nasalis|Burun kası
orbicularis oris|Ağız çevresi kası
orbital part of orbicularis oculi|Göz çevresi kası orbita parçası
palpebral part of orbicularis oculi|Göz çevresi kası göz kapağı parçası
procerus|Burun kökü kası
risorius|Gülme kası
zygomaticus major|Büyük elmacık kası
zygomaticus minor|Küçük elmacık kası
incus|Örs kemiği
malleus|Çekiç kemiği
stapes|Üzengi kemiği
gingiva|Diş eti
accessory parotid gland|Ek kulakaltı tükürük bezi
parotid duct|Kulakaltı bezi kanalı
parotid gland|Kulakaltı tükürük bezi
submandibular duct|Çenealtı bezi kanalı
soft palate|Yumuşak damak
uvula of palate|Küçük dil
laryngopharynx|Yutağın gırtlak bölümü
nasopharynx|Yutağın burun bölümü
oropharynx|Yutağın ağız bölümü
inferior parathyroid gland|Alt paratiroid bezi
superior parathyroid gland|Üst paratiroid bezi
thyroid gland|Tiroid bezi
mucosa of nasal cavity|Burun boşluğu mukozası
anterior horn of spinal cord|Omurilik ön boynuzu
posterior horn of spinal cord|Omurilik arka boynuzu
white matter of spinal cord|Omurilik ak maddesi
nucleus of accessory nerve|Aksesuar sinir çekirdeği
intermediolateral nucleus|İntermediolateral çekirdek
intermediomedial nucleus|İntermediomedial çekirdek
lateral intermediate substance|Dış ara madde
nucleus proprius|Nucleus proprius
spinal reticular process|Omurilik ağsı çıkıntısı
anterior corticospinal tract|Ön kortikospinal yol
lateral corticospinal tract|Yan kortikospinal yol
anterior fasciculus proprius|Ön öz demet
lateral fasciculus proprius|Yan öz demet
posterior fasciculus proprius|Arka öz demet
lateral vestibulospinal tract|Dış vestibulospinal yol
medial vestibulospinal tract|İç vestibulospinal yol
medial reticulospinal tract|İç retikülospinal yol
lateral reticulospinal tract|Dış retikülospinal yol
tectospinal tract|Tektospinal yol
spinotectal tract|Spinotektal yol
rubrospinal tract|Rubrospinal yol
anterior spinothalamic tract|Ön spinotalamik yol
lateral spinothalamic tract|Yan spinotalamik yol
anterior spinocerebellar tract|Ön spinoserebellar yol
posterior spinocerebellar tract|Arka spinoserebellar yol
cuneate fasciculus|Kuneat demet
gracile fasciculus|Grasil demet
posterolateral tract|Arka yan yol
sympathetic nerves|Sempatik sinirler
sympathetic trunk|Sempatik sinir zinciri
ganglia of sympathetic trunk|Sempatik zincir gangliyonları
abducens nerve|Abdusens sinir (6. kafa siniri)
facial nerve|Yüz siniri (7. kafa siniri)
chorda tympani|Korda timpani
glossopharyngeal nerve|Dil-yutak siniri (9. kafa siniri)
hypoglossal nerve|Dilaltı siniri (12. kafa siniri)
oculomotor nerve|Okülomotor sinir (3. kafa siniri)
olfactory nerve|Koku siniri (1. kafa siniri)
trigeminal nerve|Üçüz sinir (5. kafa siniri)
maxillary nerve|Üst çene siniri
meningeal branch of maxillary nerve|Üst çene siniri beyin zarı dalı
motor root of trigeminal nerve|Üçüz sinir motor kökü
sensory root of trigeminal nerve|Üçüz sinir duyu kökü
anterior division of mandibular nerve|Alt çene siniri ön bölümü
posterior division of mandibular nerve|Alt çene siniri arka bölümü
buccal nerve|Yanak siniri
inferior alveolar nerve|Alt alveoler sinir
mental nerve|Çene ucu siniri
nerve to mylohyoid muscle|Mylohyoid kas siniri
lingual nerve|Dil siniri
vagus nerve|Vagus siniri (10. kafa siniri)
vestibulocochlear nerve|İşitme ve denge siniri (8. kafa siniri)
cochlear nerve|İşitme siniri
vestibular nerve|Denge siniri
accessory nerve|Aksesuar sinir (11. kafa siniri)
spinal ganglion|Omurilik gangliyonları
cauda equina|At kuyruğu (cauda equina)
anterior root of spinal nerve|Omurilik sinirleri ön kökleri
posterior root of spinal nerve|Omurilik sinirleri arka kökleri
lateral pectoral nerve|Dış göğüs kası siniri
medial pectoral nerve|İç göğüs kası siniri
musculocutaneous nerve|Kas-deri siniri
lateral antebrachial cutaneous nerve|Önkol dış deri siniri
medial antebrachial cutaneous nerve|Önkol iç deri siniri
anterior branch of medial antebrachial cutaneous nerve|Önkol iç deri siniri ön dalı
posterior branch of medial antebrachial cutaneous nerve|Önkol iç deri siniri arka dalı
medial brachial cutaneous nerve|Kol iç deri siniri
ulnar nerve|Ulnar sinir
deep branch of ulnar nerve|Ulnar sinir derin dalı
dorsal branch of ulnar nerve|Ulnar sinir el sırtı dalı
dorsal digital branches of ulnar nerve|Ulnar sinir parmak sırtı dalları
muscular branches of ulnar nerve|Ulnar sinir kas dalları
palmar branch of ulnar nerve|Ulnar sinir avuç içi dalı
superficial branch of ulnar nerve|Ulnar sinir yüzeyel dalı
common palmar digital branches of ulnar nerve|Ulnar sinir ortak avuç içi parmak dalları
proper palmar digital branches of ulnar nerve|Ulnar sinir asıl avuç içi parmak dalları
axillary nerve|Koltuk altı siniri
muscular branches of axillary nerve|Koltuk altı siniri kas dalları
superior lateral brachial cutaneous nerve|Kol üst dış deri siniri
inferior lateral brachial cutaneous nerve|Kol alt dış deri siniri
inferior subscapular nerve|Alt kürek altı siniri
superior subscapular nerve|Üst kürek altı siniri
radial nerve|Radyal sinir
deep branch of radial nerve|Radyal sinir derin dalı
superficial branch of radial nerve|Radyal sinir yüzeyel dalı
muscular branches of radial nerve|Radyal sinir kas dalları
dorsal digital branches of radial nerve|Radyal sinir parmak sırtı dalları
posterior interosseous nerve of forearm|Önkol arka kemikler arası siniri
anterior interosseous nerve of forearm|Önkol ön kemikler arası siniri
posterior antebrachial cutaneous nerve|Önkol arka deri siniri
thoracodorsal nerve|Göğüs-sırt siniri
median nerve|Median sinir
communicating branch of median nerve with ulnar nerve|Median sinirin ulnar sinirle bağlantı dalı
common palmar digital branches of median nerve|Median sinir ortak avuç içi parmak dalları
proper palmar digital branches of median nerve|Median sinir asıl avuç içi parmak dalları
muscular branches of median nerve|Median sinir kas dalları
palmar branch of median nerve|Median sinir avuç içi dalı
dorsal scapular nerve|Kürek sırtı siniri
long thoracic nerve|Uzun göğüs siniri
subclavian nerve|Köprücük altı kası siniri
suprascapular nerve|Kürek üstü siniri
roots of brachial plexus|Kol sinir ağı kökleri
superior trunk of brachial plexus|Kol sinir ağı üst gövdesi
middle trunk of brachial plexus|Kol sinir ağı orta gövdesi
inferior trunk of brachial plexus|Kol sinir ağı alt gövdesi
anterior division of superior trunk of brachial plexus|Kol sinir ağı üst gövdesi ön bölümü
posterior division of superior trunk of brachial plexus|Kol sinir ağı üst gövdesi arka bölümü
anterior division of middle trunk of brachial plexus|Kol sinir ağı orta gövdesi ön bölümü
posterior division of middle trunk of brachial plexus|Kol sinir ağı orta gövdesi arka bölümü
anterior division of inferior trunk of brachial plexus|Kol sinir ağı alt gövdesi ön bölümü
posterior division of inferior trunk of brachial plexus|Kol sinir ağı alt gövdesi arka bölümü
posterior cord of brachial plexus|Kol sinir ağı arka kordonu
ilio-inguinal nerve|İlioinguinal sinir
iliohypogastric nerve|İliohipogastrik sinir
genitofemoral nerve|Genitofemoral sinir
femoral branch of genitofemoral nerve|Genitofemoral sinir uyluk dalı
genital branch of genitofemoral nerve|Genitofemoral sinir genital dalı
obturator nerve|Obturator sinir
anterior branch of obturator nerve|Obturator sinir ön dalı
posterior branch of obturator nerve|Obturator sinir arka dalı
femoral nerve|Femoral sinir
anterior cutaneous branches of femoral nerve|Femoral sinir ön deri dalları
saphenous nerve|Safen sinir
infrapatellar branch of saphenous nerve|Safen sinir diz kapağı altı dalı
medial crural cutaneous branches of saphenous nerve|Safen sinir bacak iç deri dalları
lateral femoral cutaneous nerve|Uyluk dış deri siniri
posterior femoral cutaneous nerve|Uyluk arka deri siniri
anterior root of posterior femoral cutaneous nerve|Uyluk arka deri siniri ön kökü
posterior root of posterior femoral cutaneous nerve|Uyluk arka deri siniri arka kökü
nerve to piriformis muscle|Piriformis kası siniri
nerve to quadratus femoris muscle|Quadratus femoris kası siniri
pudendal nerve|Pudendal sinir
sciatic nerve|Siyatik sinir
common fibular nerve|Ortak fibular sinir
deep fibular nerve|Derin fibular sinir
dorsal digital branches of deep fibular nerve|Derin fibular sinir parmak sırtı dalları
muscular branches of deep fibular nerve|Derin fibular sinir kas dalları
superficial fibular nerve|Yüzeyel fibular sinir
dorsal digital branches of superficial fibular nerve|Yüzeyel fibular sinir parmak sırtı dalları
intermediate dorsal cutaneous nerve of foot|Ayak sırtı ara deri siniri
medial dorsal cutaneous nerve of foot|Ayak sırtı iç deri siniri
sural communicating branch of common fibular nerve|Ortak fibular sinirin sural bağlantı dalı
tibial nerve|Tibial sinir
lateral plantar nerve|Dış taban siniri
common plantar digital branches of lateral plantar nerve|Dış taban siniri ortak parmak dalları
proper plantar digital branches of lateral plantar nerve|Dış taban siniri asıl parmak dalları
medial plantar nerve|İç taban siniri
common plantar digital branches of medial plantar nerve|İç taban siniri ortak parmak dalları
proper plantar digital branches of medial plantar nerve|İç taban siniri asıl parmak dalları
medial sural cutaneous nerve|Baldır iç deri siniri
sural nerve|Sural sinir
superior gluteal nerve|Üst kalça siniri
intercostal nerves|Kaburgalar arası sinirler
tympanic membrane|Kulak zarı
scala tympani|Salyangozun timpanik kanalı
scala vestibuli|Salyangozun vestibüler kanalı
anterior semicircular canal|Ön yarım daire kanalı
posterior semicircular canal|Arka yarım daire kanalı
lateral semicircular canal|Yan yarım daire kanalı
common bony limb|Yarım daire kanalları ortak bacağı
vestibule|İç kulak vestibülü
auditory tube|Östaki borusu
palatine tonsil|Bademcik
node of arch of azygos vein|Azigos ven kemeri lenf düğümü
node of ligamentum arteriosum|Ligamentum arteriosum lenf düğümü
coeliac nodes|Çölyak lenf düğümleri
brachial nodes|Kol lenf düğümleri
occipital nodes|Art kafa lenf düğümleri
splenic nodes|Dalak lenf düğümleri
thyroid nodes|Tiroid lenf düğümleri
intercostal nodes|Kaburgalar arası lenf düğümleri
supratrochlear nodes|Dirsek içi üst lenf düğümleri
buccinator node|Yanak lenf düğümü
`);

// Lenf düğümleri: "Deep popliteal nodes" -> "Derin diz arkası lenf düğümleri"
const LENF = Object.fromEntries(`inferior:alt,superior:üst,lateral:dış,medial:iç,anterior:ön,posterior:arka,deep:derin,superficial:yüzeyel,intermediate:ara,central:merkezi,apical:tepe,proximal:yakın,common:ortak,external:dış,left:sol,right:sağ,middle:orta,median:orta hat,
diaphragmatic:diyafram,epigastric:epigastrik,aortic:aort yanı,pre-aortic:aort önü,retro-aortic:aort arkası,caval:ana toplardamar yanı,precaval:ana toplardamar önü,retrocaval:ana toplardamar arkası,cystic:safra kesesi,colic:kolon,sigmoid:sigmoid kolon,lumbar:bel,pancreatic:pankreas,pancreaticoduodenal:pankreas-onikiparmak,retropyloric:pilor arkası,subpyloric:pilor altı,suprapyloric:pilor üstü,gastric:mide,gastro-omental:mide-omentum,appendicular:apandis,mesenteric:mezenter,ileocolic:ileokolik,juxta-intestinal:bağırsak yanı,paracolic:kolon yanı,precaecal:kör bağırsak önü,retrocaecal:kör bağırsak arkası,infra-auricular:kulak altı,intraglandular:bez içi,parotid:kulakaltı bezi,pre-auricular:kulak önü,mandibular:alt çene,nasolabial:burun-dudak,mastoid:kulak arkası,tibial:tibial,fibular:fibular,inguinal:kasık,superolateral:üst dış,superomedial:üst iç,popliteal:diz arkası,paratracheal:soluk borusu yanı,cervical:boyun,pretracheal:soluk borusu önü,jugular:juguler,jugulodigastric:jugulodigastrik,retropharyngeal:yutak arkası,submandibular:çene altı,submental:çene ucu altı,supraclavicular:köprücük üstü,axillary:koltuk altı,cubital:dirsek,infraclavicular:köprücük altı,interpectoral:göğüs kasları arası,iliac:iliak,sacral:sakral,subaortic:aort altı,lacunar:laküner,obturator:obturator,gluteal:kalça,pararectal:rektum yanı,vesical:mesane yanı,postvesical:mesane arkası,prevesical:mesane önü,brachiocephalic:brakiyosefalik,tracheobronchial:soluk borusu-bronş,juxta-oesophageal:yemek borusu yanı,pericardial:kalp zarı yanı,prepericardial:kalp zarı önü,thoracic:göğüs,parasternal:göğüs kemiği yanı,prevertebral:omurga önü,intrapulmonary:akciğer içi`.replace(/\n/g, '').split(',').map((x) => x.split(':')));
export function trEk(en) {
  const k = sade(en).toLowerCase(); if (TR[k]) return TR[k];
  const m = k.match(/^(.*) (nodes?)$/); if (!m) throw new Error('Türkçe adı yok: ' + en);
  const s = m[1].split(' ').map((w) => { if (!LENF[w]) throw new Error('lenf sözcüğü yok: ' + w + ' / ' + en); return LENF[w]; }).join(' ');
  return s.charAt(0).toLocaleUpperCase('tr') + s.slice(1) + (m[2] === 'node' ? ' lenf düğümü' : ' lenf düğümleri');
}

// Kaynaktaki Latincede yanlış, eksik ya da bozuk olanlar (Terminologia Anatomica'ya göre)
const LA = tablo(`
buccinator|Musculus buccinator
depressor anguli oris|Musculus depressor anguli oris
depressor labii inferioris|Musculus depressor labii inferioris
depressor septi nasi|Musculus depressor septi nasi
levator anguli oris|Musculus levator anguli oris
levator labii superioris|Musculus levator labii superioris
levator nasolabialis|Musculus levator labii superioris alaeque nasi
deep part of masseter|Pars profunda musculi masseteris
superficial part of masseter|Pars superficialis musculi masseteris
thyroid gland|Glandula thyroidea
inferior parathyroid gland|Glandula parathyroidea inferior
superior parathyroid gland|Glandula parathyroidea superior
thyroid nodes|Nodi thyroidei
medial reticulospinal tract|Tractus reticulospinalis medialis
tympanic membrane|Membrana tympani
pudendal nerve|Nervus pudendus
superior lateral brachial cutaneous nerve|Nervus cutaneus brachii lateralis superior
inferior lateral brachial cutaneous nerve|Nervus cutaneus brachii lateralis inferior
lateral antebrachial cutaneous nerve|Nervus cutaneus antebrachii lateralis
medial antebrachial cutaneous nerve|Nervus cutaneus antebrachii medialis
posterior antebrachial cutaneous nerve|Nervus cutaneus antebrachii posterior
medial brachial cutaneous nerve|Nervus cutaneus brachii medialis
lateral femoral cutaneous nerve|Nervus cutaneus femoris lateralis
posterior femoral cutaneous nerve|Nervus cutaneus femoris posterior
anterior root of posterior femoral cutaneous nerve|Radix anterior nervi cutanei femoris posterioris
posterior root of posterior femoral cutaneous nerve|Radix posterior nervi cutanei femoris posterioris
medial sural cutaneous nerve|Nervus cutaneus surae medialis
intermediate dorsal cutaneous nerve of foot|Nervus cutaneus dorsalis intermedius
medial dorsal cutaneous nerve of foot|Nervus cutaneus dorsalis medialis
communicating branch of median nerve with ulnar nerve|Ramus communicans nervi mediani cum nervo ulnari
dorsal scapular nerve|Nervus dorsalis scapulae
right gastric nodes|Nodi gastrici dextri
anterior axillary nodes|Nodi axillares anteriores
lateral axillary nodes|Nodi axillares laterales
posterior axillary nodes|Nodi axillares posteriores
infraclavicular nodes|Nodi infraclaviculares
prepericardial nodes|Nodi prepericardiaci
node of arch of azygos vein|Nodus arcus venae azygos
node of ligamentum arteriosum|Nodus ligamenti arteriosi
`);
export function laEk(en, kaynak) {
  const k = sade(en).toLowerCase(); if (LA[k]) return LA[k];
  return kaynak && kaynak.replace(/^\((.*)\)$/, '$1').replace(/ \([IVX]+\)$/, '').replace(/é/g, 'e');
}

export const HALK_EK = {
  'thyroid gland': ['tiroid', 'kalkan bezi'], 'sciatic nerve': ['siyatik', 'siyatik siniri'], 'facial nerve': ['yüz siniri', 'fasiyal sinir', 'yedinci kafa siniri'],
  'vagus nerve': ['vagus siniri', 'vagus', 'onuncu kafa siniri'], 'trigeminal nerve': ['üçüz sinir', 'trigeminal sinir', 'beşinci kafa siniri'],
  'vestibulocochlear nerve': ['işitme ve denge siniri', 'vestibulokoklear sinir', 'sekizinci kafa siniri'], 'olfactory nerve': ['koku siniri', 'olfaktör sinir', 'birinci kafa siniri'],
  'hypoglossal nerve': ['dilaltı siniri', 'hipoglossal sinir', 'on ikinci kafa siniri'], 'glossopharyngeal nerve': ['dil yutak siniri', 'glossofaringeal sinir', 'dokuzuncu kafa siniri'],
  'accessory nerve': ['aksesuar sinir', 'on birinci kafa siniri'], 'abducens nerve': ['abdusens sinir', 'altıncı kafa siniri'], 'oculomotor nerve': ['okülomotor sinir', 'üçüncü kafa siniri'],
  'superficial part of masseter': ['çiğneme kası', 'masseter'], 'deep part of masseter': ['çiğneme kası', 'masseter'], temporalis: ['temporal kas', 'temporalis kası'],
  'orbital part of orbicularis oculi': ['göz çevresi kası', 'orbicularis oculi'], 'palpebral part of orbicularis oculi': ['göz çevresi kası', 'orbicularis oculi'],
  'orbicularis oris': ['dudak kası'], buccinator: ['yanak kası'], incus: ['örs'], malleus: ['çekiç'], stapes: ['üzengi'],
  'parotid gland': ['kulakaltı bezi', 'parotis'], 'soft palate': ['yumuşak damak'], 'palatine tonsil': ['bademcikler', 'tonsil'], 'cauda equina': ['at kuyruğu', 'cauda equina'],
  'auditory tube': ['östaki tüpü', 'östaki'], 'roots of brachial plexus': ['kol sinir ağı', 'brakiyal pleksus'], 'median nerve': ['medyan sinir', 'karpal tünel siniri'],
  'scala tympani': ['salyangoz', 'koklea'], 'scala vestibuli': ['salyangoz', 'koklea'],
};
