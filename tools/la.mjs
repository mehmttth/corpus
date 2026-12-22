// BodyParts3D'nin (FMA) İngilizce yapı adlarının Latincesi (Terminologia Anatomica).
// Yön sözcüğü (sağ/sol) adda yer almaz. Yerleşik bir Latince karşılığı olmayan yapılar (damar segmentleri,
// "tributary of..." gibi veri setine özgü bölümler) için undefined döner; site orada kaynaktaki adı gösterir.

const SAYI = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
const ROMA = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const GEN = ['primi', 'secundi', 'tertii', 'quarti', 'quinti'];
const ORD = '(' + SAYI.join('|') + ')';
const rom = (s) => ROMA[SAYI.indexOf(s)];

const oku = (metin) => new Map(metin.trim().split('\n').filter((l) => l.includes('=')).map((l) => l.split('=').map((x) => x.trim())));

// Adı veri setinde zaten Latince olan kaslar: başına "Musculus" gelir
const KAS = new Set(`fibularis brevis; fibularis longus; fibularis tertius; tibialis anterior; tibialis posterior; subscapularis; levator scapulae;
levator palpebrae superioris; abductor hallucis; adductor brevis; adductor longus; adductor magnus; adductor minimus; extensor digitorum longus;
extensor hallucis brevis; extensor hallucis longus; flexor accessorius; flexor digitorum brevis; flexor digitorum longus; flexor hallucis longus;
gemellus inferior; gemellus superior; gluteus maximus; gluteus medius; gluteus minimus; gracilis; iliacus; obturator externus; obturator internus;
pectineus; piriformis; plantaris; popliteus; psoas major; quadratus femoris; rectus femoris; sartorius; semimembranosus; semitendinosus; soleus;
vastus intermedius; vastus lateralis; vastus medialis; coccygeus; iliococcygeus; pectoralis minor; pubococcygeus; puborectalis; serratus anterior;
subclavius; transversus thoracis; flexor pollicis brevis; extensor carpi ulnaris; flexor digitorum superficialis; abductor pollicis brevis;
abductor pollicis longus; anconeus; brachialis; brachioradialis; coracobrachialis; extensor carpi radialis brevis; extensor carpi radialis longus;
extensor digiti minimi; extensor digitorum; extensor indicis; extensor pollicis brevis; extensor pollicis longus; flexor carpi radialis;
flexor digitorum profundus; flexor pollicis longus; opponens pollicis; palmaris longus; pronator quadratus; supinator; supraspinatus; teres major;
teres minor; iliocostalis cervicis; iliocostalis lumborum; iliocostalis thoracis; longissimus capitis; longissimus cervicis; longissimus thoracis;
semispinalis capitis; semispinalis cervicis; semispinalis thoracis; serratus posterior inferior; serratus posterior superior; spinalis;
spinalis thoracis; splenius capitis; splenius cervicis; longus capitis; obliquus capitis inferior; obliquus capitis superior; rectus capitis anterior;
rectus capitis posterior major; rectus capitis posterior minor; rectus capitis lateralis; scalenus anterior; scalenus medius; scalenus posterior;
genioglossus; hyoglossus; levator veli palatini; tensor veli palatini; aryepiglotticus; vocalis; palatopharyngeus; salpingopharyngeus;
stylopharyngeus; tensor fasciae latae`.split(';').map((x) => x.trim()));

const AD = oku(`
gingiva of upper jaw = Gingiva maxillaris
gingiva of lower jaw = Gingiva mandibularis
iliotibial tract = Tractus iliotibialis
cricoid cartilage = Cartilago cricoidea
major alar cartilage = Cartilago alaris major
cuneiform cartilage = Cartilago cuneiformis
arytenoid cartilage = Cartilago arytenoidea
corniculate cartilage = Cartilago corniculata
thyroid cartilage = Cartilago thyroidea
hyoid bone = Os hyoideum
hip bone = Os coxae
xiphoid process = Processus xiphoideus
atlas = Atlas
axis = Axis
body of sternum = Corpus sterni
manubrium = Manubrium sterni
ethmoid = Os ethmoidale
frontal bone = Os frontale
intervertebral disk = Discus intervertebralis
intervertebral disk of axis = Discus intervertebralis axis
clavicle = Clavicula
calcaneus = Calcaneus
capitate = Os capitatum
cuboid bone = Os cuboideum
femur = Femur
fibula = Fibula
hamate = Os hamatum
humerus = Humerus
intermediate cuneiform bone = Os cuneiforme intermedium
lateral cuneiform bone = Os cuneiforme laterale
medial cuneiform bone = Os cuneiforme mediale
sesamoid bone of foot = Os sesamoideum pedis
lunate = Os lunatum
maxilla = Maxilla
nasal bone = Os nasale
palatine bone = Os palatinum
parietal bone = Os parietale
patella = Patella
pisiform = Os pisiforme
radius = Radius
scaphoid = Os scaphoideum
scapula = Scapula
talus = Talus
temporal bone = Os temporale
tibia = Tibia
trapezium = Os trapezium
trapezoid = Os trapezoideum
triquetral = Os triquetrum
ulna = Ulna
zygomatic bone = Os zygomaticum
mandible = Mandibula
navicular bone of foot = Os naviculare
occipital bone = Os occipitale
sacrum = Os sacrum
sphenoid bone = Os sphenoidale
vomer = Vomer
lacrimal bone = Os lacrimale

inferior oblique = Musculus obliquus inferior
superior oblique = Musculus obliquus superior
inferior rectus = Musculus rectus inferior
superior rectus = Musculus rectus superior
lateral rectus = Musculus rectus lateralis
medial rectus = Musculus rectus medialis
abductor digiti minimi of foot = Musculus abductor digiti minimi pedis
abductor digiti minimi of hand = Musculus abductor digiti minimi manus
flexor digiti minimi brevis of foot = Musculus flexor digiti minimi brevis pedis
flexor digiti minimi brevis of hand = Musculus flexor digiti minimi brevis manus
opponens digiti minimi of foot = Musculus opponens digiti minimi pedis
opponens digiti minimi of hand = Musculus opponens digiti minimi manus
external anal sphincter = Musculus sphincter ani externus
external intercostal muscle = Musculus intercostalis externus
internal intercostal muscle = Musculus intercostalis internus
innermost intercostal muscle = Musculus intercostalis intimus
external oblique = Musculus obliquus externus abdominis
set of levatores costarum breves = Musculi levatores costarum breves
set of levatores costarum longi = Musculi levatores costarum longi
infraspinatus muscle = Musculus infraspinatus
set of dorsal interossei of hand = Musculi interossei dorsales manus
set of palmar interossei of hand = Musculi interossei palmares
set of lumbricals of hand = Musculi lumbricales manus
lumbar rotator = Musculus rotator lumborum
cervical rotator = Musculus rotator cervicis
thoracic rotator = Musculus rotator thoracis
rhomboid major = Musculus rhomboideus major
rhomboid minor = Musculus rhomboideus minor
lateral lumbar intertransversarius = Musculus intertransversarius lateralis lumborum
medial lumbar intertransversarius = Musculus intertransversarius medialis lumborum
set of anterior cervical intertransversarii = Musculi intertransversarii anteriores cervicis
set of posterior cervical intertransversarii = Musculi intertransversarii posteriores cervicis
set of interspinales lumborum = Musculi interspinales lumborum
set of interspinales cervicis = Musculi interspinales cervicis
interspinalis thoracis = Musculus interspinalis thoracis
digastric = Musculus digastricus
platysma = Platysma
geniohyoid = Musculus geniohyoideus
mylohyoid = Musculus mylohyoideus
omohyoid = Musculus omohyoideus
sternohyoid = Musculus sternohyoideus
stylohyoid = Musculus stylohyoideus
thyrohyoid = Musculus thyrohyoideus
sternothyroid = Musculus sternothyroideus
sternocleidomastoid = Musculus sternocleidomastoideus
uvular muscle = Musculus uvulae
lateral crico-arytenoid = Musculus cricoarytenoideus lateralis
posterior crico-arytenoid = Musculus cricoarytenoideus posterior
oblique arytenoid = Musculus arytenoideus obliquus
transverse arytenoid = Musculus arytenoideus transversus
thyro-arytenoid = Musculus thyroarytenoideus
diaphragm = Diaphragma
inferior pharyngeal constrictor = Musculus constrictor pharyngis inferior
middle pharyngeal constrictor = Musculus constrictor pharyngis medius
superior pharyngeal constrictor = Musculus constrictor pharyngis superior
abdominal part of pectoralis major = Pars abdominalis musculi pectoralis majoris
clavicular part of pectoralis major = Pars clavicularis musculi pectoralis majoris
sternocostal part of pectoralis major = Pars sternocostalis musculi pectoralis majoris
acromial part of deltoid = Pars acromialis musculi deltoidei
clavicular part of deltoid = Pars clavicularis musculi deltoidei
spinal part of deltoid = Pars spinalis musculi deltoidei
ascending part of trapezius = Pars ascendens musculi trapezii
descending part of trapezius = Pars descendens musculi trapezii
transverse part of trapezius = Pars transversa musculi trapezii
oblique part of cricothyroid = Pars obliqua musculi cricothyroidei
straight part of cricothyroid = Pars recta musculi cricothyroidei

basilar artery = Arteria basilaris
vertebral artery = Arteria vertebralis
ophthalmic artery = Arteria ophthalmica
anterior cerebral artery = Arteria cerebri anterior
anterior communicating artery = Arteria communicans anterior
posterior communicating artery = Arteria communicans posterior
anterior inferior cerebellar artery = Arteria inferior anterior cerebelli
posterior inferior cerebellar artery = Arteria inferior posterior cerebelli
superior cerebellar artery = Arteria superior cerebelli
anterior spinal artery = Arteria spinalis anterior
anterior choroidal artery = Arteria choroidea anterior
callosomarginal artery = Arteria callosomarginalis
pericallosal artery = Arteria pericallosa
lateral occipital artery = Arteria occipitalis lateralis
medial occipital artery = Arteria occipitalis medialis
lateral frontobasal artery = Arteria frontobasalis lateralis
medial frontobasal artery = Arteria frontobasalis medialis
internal carotid artery = Arteria carotis interna
common carotid artery = Arteria carotis communis
celiac artery = Truncus coeliacus
celiac trunk = Truncus coeliacus
brachiocephalic artery = Truncus brachiocephalicus
costocervical trunk = Truncus costocervicalis
thyrocervical trunk = Truncus thyrocervicalis
pulmonary trunk = Truncus pulmonalis
trunk of thoraco-acromial artery = Arteria thoracoacromialis
trunk of gastroduodenal artery = Arteria gastroduodenalis
arch of aorta = Arcus aortae
ascending aorta = Aorta ascendens
descending aorta = Aorta descendens
descending thoracic aorta = Aorta thoracica
abdominal aorta = Aorta abdominalis
superior intercostal artery = Arteria intercostalis suprema
posterior intercostal arteries = Arteriae intercostales posteriores
dorsalis pedis artery = Arteria dorsalis pedis
arcuate artery = Arteria arcuata
plantar arch = Arcus plantaris
deep palmar arch = Arcus palmaris profundus
superficial palmar arterial arch = Arcus palmaris superficialis
deep plantar artery = Arteria plantaris profunda
descending genicular artery = Arteria descendens genus
middle genicular artery = Arteria media genus
inferior lateral genicular artery = Arteria inferior lateralis genus
inferior medial genicular artery = Arteria inferior medialis genus
lateral superior genicular artery = Arteria superior lateralis genus
medial superior genicular artery = Arteria superior medialis genus
lateral circumflex femoral artery = Arteria circumflexa femoris lateralis
descending branch of lateral circumflex femoral artery = Ramus descendens arteriae circumflexae femoris lateralis
dorsal carpal branch of ulnar artery = Ramus carpalis dorsalis arteriae ulnaris
anterior inferior pancreaticoduodenal artery = Arteria pancreaticoduodenalis inferior anterior
anterior tibial recurrent artery = Arteria recurrens tibialis anterior
set of perforating arteries = Arteriae perforantes
set of common plantar digital arteries = Arteriae digitales plantares communes
set of plantar digital arteries proper = Arteriae digitales plantares propriae
set of dorsal digital arteries = Arteriae digitales dorsales
set of dorsal metacarpal arteries = Arteriae metacarpales dorsales
dorsal digital artery of foot = Arteria digitalis dorsalis pedis
plantar metatarsal artery = Arteria metatarsalis plantaris
palmar metacarpal artery = Arteria metacarpalis palmaris
anterior circumflex humeral artery = Arteria circumflexa humeri anterior
posterior circumflex humeral artery = Arteria circumflexa humeri posterior
circumflex scapular artery = Arteria circumflexa scapulae
anterior interosseous artery = Arteria interossea anterior
common interosseous artery = Arteria interossea communis
recurrent interosseous artery = Arteria interossea recurrens
inferior ulnar collateral artery = Arteria collateralis ulnaris inferior
superior ulnar collateral artery = Arteria collateralis ulnaris superior
radial recurrent artery = Arteria recurrens radialis
deep brachial artery = Arteria profunda brachii
transverse cervical artery = Arteria transversa cervicis
dorsal scapular artery = Arteria dorsalis scapulae
arteria radialis indicis = Arteria radialis indicis
arteria princeps pollicis = Arteria princeps pollicis
hepatic artery proper = Arteria hepatica propria
appendicular artery = Arteria appendicularis
anterior cecal artery = Arteria caecalis anterior
posterior cecal artery = Arteria caecalis posterior
dorsal pancreatic artery = Arteria pancreatica dorsalis
great pancreatic artery = Arteria pancreatica magna
inferior pancreatic artery = Arteria pancreatica inferior
caudal pancreatic artery = Arteria caudae pancreatis
anterior superior pancreaticoduodenal artery = Arteria pancreaticoduodenalis superior anterior
posterior superior pancreaticoduodenal artery = Arteria pancreaticoduodenalis superior posterior
subclavian artery = Arteria subclavia
dorsal artery of penis = Arteria dorsalis penis
gastro-epiploic artery = Arteria gastroomentalis
marginal artery of colon = Arteria marginalis coli

portal vein = Vena portae hepatis
hepatic portal vein = Vena portae hepatis
inferior vena cava = Vena cava inferior
superior vena cava = Vena cava superior
azygos vein = Vena azygos
hemiazygos vein = Vena hemiazygos
accessory hemiazygos vein = Vena hemiazygos accessoria
coronary sinus = Sinus coronarius
great cardiac vein = Vena cardiaca magna
middle cardiac vein = Vena cardiaca media
small cardiac vein = Vena cardiaca parva
anterior cardiac vein = Vena cardiaca anterior
anterior interventricular vein = Vena interventricularis anterior
great saphenous vein = Vena saphena magna
small saphenous vein = Vena saphena parva
deep femoral vein = Vena profunda femoris
set of perforating veins = Venae perforantes
set of anterior intercostal veins = Venae intercostales anteriores
set of plantar digital veins = Venae digitales plantares
set of dorsal digital veins = Venae digitales dorsales
deep dorsal vein of penis = Vena dorsalis profunda penis
superficial dorsal vein of penis = Vena dorsalis superficialis penis
dorsal venous arch of foot = Arcus venosus dorsalis pedis
plantar venous arch of foot = Arcus venosus plantaris
deep palmar venous arch = Arcus venosus palmaris profundus
superficial palmar venous arch = Arcus venosus palmaris superficialis
dorsal venous network of hand = Rete venosum dorsale manus
dorsal metacarpal vein = Vena metacarpalis dorsalis
palmar metacarpal vein = Vena metacarpalis palmaris
plantar metatarsal vein = Vena metatarsalis plantaris
lateral circumflex femoral vein = Vena circumflexa femoris lateralis
medial circumflex femoral vein = Vena circumflexa femoris medialis
anterior circumflex humeral vein = Vena circumflexa humeri anterior
circumflex scapular vein = Vena circumflexa scapulae
median antebrachial vein = Vena mediana antebrachii
median cubital vein = Vena mediana cubiti
common palmar digital vein = Vena digitalis palmaris communis
brachiocephalic vein = Vena brachiocephalica
subclavian vein = Vena subclavia
ascending lumbar vein = Vena lumbalis ascendens
gastroepiploic vein = Vena gastroomentalis
internal pudendal vein = Vena pudenda interna
obturator vein = Vena obturatoria

optic nerve = Nervus opticus
ophthalmic nerve = Nervus ophthalmicus
frontal nerve = Nervus frontalis
lacrimal nerve = Nervus lacrimalis
nasociliary nerve = Nervus nasociliaris
trochlear nerve = Nervus trochlearis
infratrochlear nerve = Nervus infratrochlearis
supratrochlear nerve = Nervus supratrochlearis
supra-orbital nerve = Nervus supraorbitalis
anterior ethmoidal nerve = Nervus ethmoidalis anterior
posterior ethmoidal nerve = Nervus ethmoidalis posterior
long ciliary nerve = Nervus ciliaris longus
short ciliary nerve = Nervus ciliaris brevis
ciliary ganglion = Ganglion ciliare
superior branch of oculomotor nerve = Ramus superior nervi oculomotorii
inferior branch of oculomotor nerve = Ramus inferior nervi oculomotorii
angular gyrus = Gyrus angularis
cingulate gyrus = Gyrus cinguli
fusiform gyrus = Gyrus fusiformis
parahippocampal gyrus = Gyrus parahippocampalis
supramarginal gyrus = Gyrus supramarginalis
orbital gyrus = Gyrus orbitalis
precentral gyrus = Gyrus precentralis
postcentral gyrus = Gyrus postcentralis
superior frontal gyrus = Gyrus frontalis superior
middle frontal gyrus = Gyrus frontalis medius
inferior frontal gyrus = Gyrus frontalis inferior
middle temporal gyrus = Gyrus temporalis medius
inferior temporal gyrus = Gyrus temporalis inferior
superior parietal lobule = Lobulus parietalis superior
occipital lobe = Lobus occipitalis
anterior commissure = Commissura anterior
posterior commissure = Commissura posterior
commissure of fornix of forebrain = Commissura fornicis
fornix of forebrain = Fornix
brachium of superior colliculus = Brachium colliculi superioris
brachium of inferior colliculus = Brachium colliculi inferioris
superior colliculus = Colliculus superior
inferior colliculus = Colliculus inferior
central canal of spinal cord = Canalis centralis medullae spinalis
cerebral aqueduct = Aqueductus mesencephali
corpus callosum = Corpus callosum
habenula = Habenula
insula = Insula
internal capsule = Capsula interna
amygdala = Corpus amygdaloideum
caudate nucleus = Nucleus caudatus
globus pallidus = Globus pallidus
hippocampus = Hippocampus
hypothalamus = Hypothalamus
thalamus = Thalamus
putamen = Putamen
interpeduncular fossa = Fossa interpeduncularis
lamina terminalis = Lamina terminalis
lateral geniculate body = Corpus geniculatum laterale
medial geniculate body = Corpus geniculatum mediale
mammillary body = Corpus mammillare
medulla oblongata = Medulla oblongata
midbrain = Mesencephalon
optic chiasm = Chiasma opticum
optic tract = Tractus opticus
peduncle of midbrain = Pedunculus cerebri
pons = Pons
stria medullaris of thalamus = Stria medullaris thalami
stria terminalis = Stria terminalis
tuber cinereum = Tuber cinereum
cerebellum = Cerebellum
tentorium cerebelli = Tentorium cerebelli

third ventricle = Ventriculus tertius
fourth ventricle = Ventriculus quartus
lateral ventricle = Ventriculus lateralis
interventricular foramen = Foramen interventriculare
anterior leaflet of mitral valve = Cuspis anterior valvae mitralis
posterior leaflet of mitral valve = Cuspis posterior valvae mitralis
anterior leaflet of tricuspid valve = Cuspis anterior valvae tricuspidalis
posterior leaflet of tricuspid valve = Cuspis posterior valvae tricuspidalis
septal leaflet of tricuspid valve = Cuspis septalis valvae tricuspidalis

anterior chamber of eyeball = Camera anterior bulbi oculi
choroid = Choroidea
corona ciliaris = Corona ciliaris
cornea = Cornea
common tendinous ring = Anulus tendineus communis
iris = Iris
lens = Lens
sclera = Sclera
lacrimal canaliculus = Canaliculus lacrimalis
lacrimal gland = Glandula lacrimalis
lacrimal lake = Lacus lacrimalis
lacrimal sac = Saccus lacrimalis
nasolacrimal duct = Ductus nasolacrimalis
optic part of retina = Pars optica retinae
suspensory ligament of lens = Zonula ciliaris
tarsal plate of upper eyelid = Tarsus superior
tarsal plate of lower eyelid = Tarsus inferior
vitreous body = Corpus vitreum
flexor retinaculum of wrist = Retinaculum musculorum flexorum manus
external ear = Auris externa

main bronchus = Bronchus principalis
main bronchus proper = Bronchus principalis
trachea = Trachea
epiglottis = Epiglottis
lateral nasal cartilage = Cartilago nasi lateralis
septal nasal cartilage = Cartilago septi nasi
inferior nasal concha = Concha nasalis inferior

pancreas = Pancreas
pancreatic duct = Ductus pancreaticus
esophagus = Oesophagus
stomach = Gaster
appendix = Appendix vermiformis
ascending colon = Colon ascendens
transverse colon = Colon transversum
descending colon = Colon descendens
taenia libera = Taenia libera
taenia mesocolica = Taenia mesocolica
taenia omentalis = Taenia omentalis
rectum = Rectum
duodenum = Duodenum
tongue = Lingua
sublingual gland = Glandula sublingualis
submandibular gland = Glandula submandibularis
caudate lobe of liver = Lobus caudatus hepatis
gallbladder = Vesica biliaris
common hepatic duct = Ductus hepaticus communis
cystic duct = Ductus cysticus
mesentery of small intestine = Mesenterium
mesoappendix = Mesoappendix
transverse mesocolon = Mesocolon transversum

trochlea of superior oblique = Trochlea musculi obliqui superioris
tendon of levator palpebrae superioris = Tendo musculi levatoris palpebrae superioris
interosseous membrane of leg = Membrana interossea cruris
interosseous membrane of forearm = Membrana interossea antebrachii
calcaneal tendon = Tendo calcaneus
long plantar ligament = Ligamentum plantare longum
linea alba = Linea alba
tendinous arch of levator ani = Arcus tendineus musculi levatoris ani
pineal body = Glandula pinealis
pituitary gland = Glandula pituitaria
spleen = Splen
pterygomandibular raphe = Raphe pterygomandibularis
pharyngeal raphe = Raphe pharyngis
stylohyoid ligament = Ligamentum stylohyoideum
hyo-epiglottic ligament = Ligamentum hyoepiglotticum
thyro-epiglottic ligament = Ligamentum thyroepiglotticum
conus elasticus = Conus elasticus
lateral thyrohyoid ligament = Ligamentum thyrohyoideum laterale
median thyrohyoid ligament = Ligamentum thyrohyoideum medianum
median cricothyroid ligament = Ligamentum cricothyroideum medianum
thyrohyoid membrane = Membrana thyrohyoidea
vocal ligament = Ligamentum vocale
adrenal gland = Glandula suprarenalis
corpus cavernosum of penis = Corpus cavernosum penis
corpus spongiosum of penis = Corpus spongiosum penis
glans penis = Glans penis
deferent duct = Ductus deferens
epididymis = Epididymis
seminal vesicle = Glandula vesiculosa
testis = Testis
prostate = Prostata
ureter = Ureter
kidney = Ren
urethra = Urethra
urinary bladder = Vesica urinaria
lobe of thymus = Lobus thymi
`);

// Kas başları: "Long head of biceps brachii" -> "Caput longum musculi bicipitis brachii"
const BAS = { long: 'longum', short: 'breve', lateral: 'laterale', medial: 'mediale', oblique: 'obliquum', transverse: 'transversum', humeral: 'humerale', ulnar: 'ulnare', superficial: 'superficiale' };
const KAS_GEN = {
  'biceps brachii': 'bicipitis brachii', 'triceps brachii': 'tricipitis brachii', 'biceps femoris': 'bicipitis femoris', gastrocnemius: 'gastrocnemii',
  'flexor hallucis brevis': 'flexoris hallucis brevis', 'adductor hallucis': 'adductoris hallucis', 'adductor pollicis': 'adductoris pollicis',
  'flexor pollicis brevis': 'flexoris pollicis brevis', 'pronator teres': 'pronatoris teretis', 'flexor carpi ulnaris': 'flexoris carpi ulnaris',
};
// Parmaklar, tamlayan durumunda
const PARMAK = { 'index finger': 'indicis', 'middle finger': 'digiti medii', 'ring finger': 'digiti anularis', 'little finger': 'digiti minimi manus', thumb: 'pollicis', 'big toe': 'hallucis', 'little toe': 'digiti minimi pedis' };

// Damar sıfatları (arteria ve vena dişildir). Yalnızca buradaki sözcüklerden oluşan düzenli adlar kurulur.
const YER = {
  femoral: 'femoralis', popliteal: 'poplitea', tibial: 'tibialis', fibular: 'fibularis', axillary: 'axillaris', brachial: 'brachialis', radial: 'radialis', ulnar: 'ulnaris',
  subscapular: 'subscapularis', suprascapular: 'suprascapularis', thoracodorsal: 'thoracodorsalis', thoracic: 'thoracica', epigastric: 'epigastrica', phrenic: 'phrenica',
  iliac: 'iliaca', suprarenal: 'suprarenalis', colic: 'colica', gastric: 'gastrica', testicular: 'testicularis', lumbar: 'lumbalis', sigmoid: 'sigmoidea', rectal: 'rectalis',
  plantar: 'plantaris', tarsal: 'tarsalis', thyroid: 'thyroidea', cervical: 'cervicalis', intercostal: 'intercostalis', subcostal: 'subcostalis', musculophrenic: 'musculophrenica',
  basilic: 'basilica', cephalic: 'cephalica', hepatic: 'hepatica', pulmonary: 'pulmonalis', renal: 'renalis', mesenteric: 'mesenterica', splenic: 'splenica', ileal: 'ilealis', ileocolic: 'ileocolica',
  jugular: 'jugularis', gluteal: 'glutea', sacral: 'sacralis', iliolumbar: 'iliolumbalis', pancreaticoduodenal: 'pancreaticoduodenalis',
};
const NITELIK = {
  anterior: 'anterior', posterior: 'posterior', superior: 'superior', inferior: 'inferior', lateral: 'lateralis', medial: 'medialis', median: 'mediana', middle: 'media',
  internal: 'interna', external: 'externa', common: 'communis', superficial: 'superficialis', deep: 'profunda',
};
const OMUR = { thoracic: 'thoracica', lumbar: 'lumbalis', cervical: 'cervicalis' };
const OMUR_GEN = { thoracic: 'thoracicae', lumbar: 'lumbalis', cervical: 'cervicalis' };

function duzenli(n) {
  const kural = (rx) => n.match(new RegExp('^' + rx + '$'));
  let m;
  if ((m = kural(`${ORD} (thoracic|lumbar|cervical) vertebra`))) return `Vertebra ${OMUR[m[2]]} ${rom(m[1])}`;
  if ((m = kural(`intervertebral disk of ${ORD} (thoracic|lumbar|cervical) vertebra`))) return `Discus intervertebralis vertebrae ${OMUR_GEN[m[2]]} ${rom(m[1])}`;
  if ((m = kural(`${ORD} rib`))) return `Costa ${rom(m[1])}`;
  if ((m = kural(`${ORD} costal cartilage`))) return `Cartilago costalis ${rom(m[1])}`;
  if ((m = kural(`${ORD} (metacarpal|metatarsal) bone`))) return `Os ${m[2] === 'metacarpal' ? 'metacarpi' : 'metatarsi'} ${rom(m[1])}`;
  if ((m = kural(`(upper|lower) (first|second) secondary (molar|premolar) tooth`))) return `Dens ${m[3]}is ${m[2] === 'first' ? 'primus' : 'secundus'} ${m[1] === 'upper' ? 'superior' : 'inferior'}`;
  if ((m = kural('(upper|lower) (?:(central|lateral) )?secondary (incisor|canine) tooth')))
    return `Dens ${m[3] === 'canine' ? 'caninus' : 'incisivus ' + (m[2] === 'central' ? 'medialis' : 'lateralis')} ${m[1] === 'upper' ? 'superior' : 'inferior'}`;
  if ((m = kural('(proximal|middle|distal) phalanx of (.+)'))) {
    const t = m[2].match(new RegExp(`^${ORD} toe$`)), p = PARMAK[m[2]] || (t && `digiti ${GEN[SAYI.indexOf(t[1])]} pedis`);
    return p && `Phalanx ${{ proximal: 'proximalis', middle: 'media', distal: 'distalis' }[m[1]]} ${p}`;
  }
  if ((m = kural(`${ORD} lumbrical of foot`))) return `Musculus lumbricalis pedis ${rom(m[1])}`;
  if ((m = kural(`${ORD} plantar interosseous of foot`))) return `Musculus interosseus plantaris ${rom(m[1])}`;
  if ((m = kural(`${ORD} posterior intercostal artery`))) return `Arteria intercostalis posterior ${rom(m[1])}`;
  if ((m = kural(`${ORD} common palmar digital artery`))) return `Arteria digitalis palmaris communis ${rom(m[1])}`;
  if ((m = kural('(?:medial |lateral )?proper palmar digital (artery|vein) of (.+)')) && PARMAK[m[2]]) return `${m[1] === 'artery' ? 'Arteria' : 'Vena'} digitalis palmaris propria ${PARMAK[m[2]]}`;
  if ((m = kural('(\\w+) head of (.+)')) && BAS[m[1]] && KAS_GEN[m[2]]) return `Caput ${BAS[m[1]]} musculi ${KAS_GEN[m[2]]}`;
  if ((m = kural('(.+) (artery|vein)'))) {
    const w = m[1].split(' '), yer = YER[w.at(-1)], nit = w.slice(0, -1).map((x) => NITELIK[x]);
    // Birden çok niteliğin Latincede sırası değişir; yalnızca tek nitelikli adlar kurulur
    if (yer && nit.length <= 1 && nit.every(Boolean)) return [m[2] === 'artery' ? 'Arteria' : 'Vena', yer, ...nit].join(' ');
  }
}

/** Yön sözcüğü atılmış İngilizce addan Latince ad; yerleşik karşılığı yoksa undefined. */
export function la(name) {
  const n = name.toLowerCase().trim();
  if (AD.has(n)) return AD.get(n);
  if (KAS.has(n)) return 'Musculus ' + n;
  return duzenli(n) || undefined;
}
export const LA_ANAHTAR = [...AD.keys(), ...KAS];
