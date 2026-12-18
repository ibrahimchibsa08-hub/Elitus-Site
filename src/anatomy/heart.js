import * as THREE from 'three'

// Schematic region: anterior mediastinum & heart. Original procedural geometry, no third-party assets.
export const layerSpecs = [
  { id: 'skin', label: 'Skin / fascia', color: '#b98369', offset: [0, 0, .56] },
  { id: 'superficial', label: 'Superficial muscles', color: '#b85f68', offset: [0, 0, .36] },
  { id: 'deep', label: 'Deep muscles', color: '#8f4857', offset: [0, 0, .20] },
  { id: 'bones', label: 'Bones / ligaments', color: '#e5d6b7', offset: [0, -.18, -.10] },
  { id: 'arteries', label: 'Arteries', color: '#ef5158', offset: [.22, 0, 0] },
  { id: 'veins', label: 'Veins', color: '#4f8be8', offset: [-.22, 0, 0] },
  { id: 'nerves', label: 'Nerves', color: '#f0d657', offset: [0, 0, -.27] },
  { id: 'lymphatics', label: 'Lymphatics', color: '#60d2a7', offset: [0, .20, 0] },
  { id: 'organs', label: 'Organs', color: '#da647b', offset: [0, 0, .12] },
]
const info = (ta, course, supply, clinical) => ({ ta, course, supply, clinical })
const D = {
  sternum: info('Sternum', 'Manubrium, body and xiphoid process form the anterior midline of the thoracic cage; the sternal angle marks the 2nd costal cartilage.', 'Ossification from multiple centers; periosteal sensory supply is via anterior cutaneous branches of intercostal nerves.', 'The sternal angle is a key surface landmark for counting ribs and locating the transverse thoracic plane (T4/T5).'),
  rib: info('Costa (typical rib)', 'A typical rib articulates posteriorly with thoracic vertebrae and anteriorly with its costal cartilage.', 'Intercostal neurovascular bundle runs in the costal groove, arranged superior-to-inferior as vein, artery, nerve.', 'Needle entry for pleural procedures is just superior to a rib to avoid the main neurovascular bundle in the groove.'),
  costal: info('Cartilago costalis', 'Hyaline cartilage connects the anterior end of a rib to the sternum or to the costal margin.', 'Avascular cartilage receives nutrients by diffusion; adjacent intercostal nerves provide regional sensation.', 'Costochondritis causes localized anterior chest-wall pain, often near the costochondral junctions.'),
  pecMajor: info('Musculus pectoralis major', 'Clavicular head: medial half of clavicle; sternocostal head: sternum and upper costal cartilages. Inserts on the lateral lip of the intertubercular sulcus.', 'Medial and lateral pectoral nerves (C5–T1); pectoral branch of the thoracoacromial artery and lateral thoracic artery.', 'A pectoralis major flap can be used for reconstruction; weakness impairs adduction and medial rotation of the arm.'),
  intercostal: info('Musculi intercostales externi', 'Fibres run inferomedially from the rib above to the rib below; extend from rib tubercles to costochondral junctions.', 'Intercostal nerves (T1–T11); intercostal arteries, including anterior branches of the internal thoracic artery.', 'Intercostal spaces are approached just superior to the rib below, protecting the main neurovascular bundle.'),
  transversus: info('Musculus transversus thoracis', 'Arises from the posterior surface of the lower sternum and xiphoid; inserts on costal cartilages 2–6.', 'Intercostal nerves (typically T2–T6); internal thoracic vessels.', 'It is a thin landmark muscle on the deep surface of the anterior thoracic wall, encountered in internal thoracic artery harvest.'),
  heart: info('Cor', 'A muscular pump in the middle mediastinum, enclosed by pericardium; its base faces posteriorly and its apex points inferolaterally to the left.', 'Cardiac plexus: sympathetic fibres from cervical/upper thoracic ganglia and parasympathetic fibres from the vagus. Coronary arteries arise from the ascending aorta.', 'The apex beat is usually palpable in the left 5th intercostal space near the midclavicular line.'),
  ra: info('Atrium dextrum', 'Forms the right border of the heart; receives the superior and inferior venae cavae and the coronary sinus.', 'SA node usually supplied by the right coronary artery; atrial myocardium receives branches from the RCA and circumflex artery.', 'The right atrium is the usual site for central venous catheter tip positioning and right atrial pressure assessment.'),
  rv: info('Ventriculus dexter', 'Forms most of the anterior (sternocostal) surface; empties through the pulmonary valve into the pulmonary trunk.', 'Right coronary artery and its branches; right ventricle is predominantly supplied by the RCA in right-dominant circulation.', 'The right ventricle lies immediately deep to the sternum and is vulnerable in penetrating anterior chest trauma.'),
  la: info('Atrium sinistrum', 'Forms most of the base of the heart and receives four pulmonary veins.', 'Atrial branches of the circumflex artery; autonomic input via the cardiac plexus.', 'The left atrium is the most posterior cardiac chamber; enlargement may compress the oesophagus.'),
  lv: info('Ventriculus sinister', 'Forms the apex and left border; ejects blood through the aortic valve into the aorta.', 'Left coronary artery via the anterior interventricular and circumflex branches in most hearts.', 'Left ventricular hypertrophy may produce a displaced, sustained apex beat.'),
  lungs: info('Pulmo (anterior lung surface)', 'The mediastinal surface of each lung faces the mediastinum; the cardiac notch is present on the left lung.', 'Pulmonary plexus (vagal parasympathetic and sympathetic fibres); pulmonary arteries carry deoxygenated blood and pulmonary veins return oxygenated blood.', 'The left cardiac notch accommodates part of the heart; lung borders move with respiration.'),
  pericardium: info('Pericardium', 'Fibrous pericardium encloses the heart and blends inferiorly with the central tendon of the diaphragm; serous pericardium has parietal and visceral layers.', 'Fibrous and parietal pericardium: phrenic nerves (C3–C5). Visceral layer: autonomic fibres. Pericardiacophrenic vessels accompany the phrenic nerve.', 'Pericardiocentesis may be performed via a subxiphoid or parasternal approach, with careful attention to pleura and internal thoracic vessels.'),
  thymus: info('Thymus', 'A bilobed lymphoepithelial organ in the superior and anterior mediastinum; prominent in children and involutes after puberty.', 'Arterial twigs from internal thoracic and inferior thyroid arteries; venous drainage to brachiocephalic and internal thoracic veins.', 'Thymic enlargement or a thymoma may be associated with myasthenia gravis and can widen the anterior mediastinal shadow.'),
  aorta: info('Aorta (pars ascendens et arcus aortae)', 'Ascends from the left ventricle, arches posteriorly and to the left, then continues as the descending thoracic aorta; gives the brachiocephalic trunk, left common carotid and left subclavian arteries.', 'Elastic artery; coronary arteries arise from the aortic sinuses just above the aortic valve.', 'Aortic arch relations and the left recurrent laryngeal nerve are important in mediastinal masses and aneurysm assessment.'),
  pulmonary: info('Truncus pulmonalis', 'Arises from the right ventricle, ascends anterior to the aorta and divides beneath the aortic arch into right and left pulmonary arteries.', 'Carries deoxygenated blood; its proximal wall has small vasa vasorum.', 'A dilated pulmonary trunk can indicate pulmonary hypertension.'),
  coronary: info('Arteriae coronariae', 'Right and left coronary arteries arise from the corresponding aortic sinuses; the left main divides into anterior interventricular and circumflex branches.', 'Supply myocardium; venous blood drains mainly through cardiac veins to the coronary sinus.', 'Coronary occlusion causes myocardial ischaemia; the anterior interventricular artery is commonly called the LAD.'),
  svc: info('Vena cava superior', 'Formed by the right and left brachiocephalic veins; descends in the right superior mediastinum to enter the right atrium.', 'Drains the head, neck, upper limbs and thorax above the diaphragm; receives the azygos vein.', 'SVC obstruction causes facial/upper-limb venous congestion and distended superficial veins.'),
  veins: info('Venae pulmonales', 'Usually four pulmonary veins enter the posterior aspect of the left atrium.', 'Return oxygenated blood from the lungs to the left atrium; they have no valves at their atrial openings.', 'Pulmonary vein isolation is a common catheter-ablation strategy for selected atrial fibrillation.'),
  ivc: info('Vena cava inferior', 'Passes through the caval opening of the diaphragm at T8 and enters the inferior aspect of the right atrium.', 'Drains the lower limbs, pelvis and abdomen; formed by the common iliac veins.', 'The IVC is an important landmark in abdominal and cardiac imaging and in venous access planning.'),
  phrenic: info('Nervus phrenicus', 'Descends on the anterior scalene, enters the thorax posterior to the subclavian vein, then runs anterior to the lung root on the fibrous pericardium to the diaphragm.', 'C3–C5 (especially C4); motor to diaphragm, sensory to fibrous/parietal pericardium, mediastinal pleura and central diaphragmatic pleura/peritoneum.', 'Unilateral injury causes an elevated hemidiaphragm; remember “phrenic passes anterior to the root.”'),
  vagus: info('Nervus vagus', 'Enters the thorax posterior to the lung root; contributes to the cardiac, pulmonary and oesophageal plexuses. The left recurrent laryngeal nerve loops under the aortic arch.', 'CN X; parasympathetic supply to thoracic viscera and visceral afferents.', 'The left recurrent laryngeal nerve may be compressed by an aortic arch aneurysm or enlarged mediastinal nodes, causing hoarseness.'),
  thoracicDuct: info('Ductus thoracicus', 'Ascends through the posterior mediastinum and terminates at the left venous angle (junction of left internal jugular and subclavian veins).', 'Drains lymph from most of the body, except the right upper quadrant, which drains to the right lymphatic duct.', 'Thoracic duct injury can cause a chylothorax; its termination is a landmark during left lower-neck surgery.'),
  nodes: info('Nodi lymphoidei mediastinales anteriores', 'Anterior mediastinal nodes lie along the sternum and internal thoracic vessels; efferents communicate with bronchomediastinal trunks.', 'Drain anterior thoracic wall, breast and mediastinal structures; lymph ultimately reaches the venous angles.', 'Enlarged mediastinal nodes may be seen with infection, lymphoma or metastatic disease.'),
}

export function buildHeart() {
  const meshes = [], sphereGeo = new THREE.SphereGeometry(1, 28, 20), boxGeo = new THREE.BoxGeometry(1, 1, 1)
  const add = (name, layer, geometry, position, scale, rotation, color, details, opacity = 1) => {
    const wet = ['organs', 'arteries', 'veins', 'nerves', 'lymphatics'].includes(layer)
    const material = new THREE.MeshPhysicalMaterial({ color, roughness: wet ? .36 : .62, metalness: 0, clearcoat: wet ? .4 : .05, clearcoatRoughness: .4, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })
    const m = new THREE.Mesh(geometry, material)
    m.position.set(...position); m.scale.set(...scale); m.rotation.set(...rotation)
    m.userData = { name, layer, details }; meshes.push(m)
  }
  const sphere = (name, layer, p, s, color, d, o = {}) => add(name, layer, sphereGeo, p, s, o.rotation || [0, 0, 0], color, d, o.opacity)
  const box = (name, layer, p, s, color, d) => add(name, layer, boxGeo, p, s, [0, 0, 0], color, d)
  const tube = (name, layer, pts, r, color, d, seg = 36) => add(name, layer,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8, false), [0, 0, 0], [1, 1, 1], [0, 0, 0], color, d)
  const bone = '#e6d9bf', muscle = '#a94e5b'

  sphere('Anterior thoracic fascia', 'skin', [0, .06, -.15], [.94, .94, .16], '#b98270', info('Fascia thoracica (anterior)', 'Superficial fascia and deep pectoral fascia cover the anterior thoracic wall; the deep fascia invests pectoralis major.', 'Cutaneous sensation is carried by anterior and lateral cutaneous branches of intercostal nerves.', 'The plane deep to pectoral fascia is used in breast and chest-wall dissection.'), { opacity: .14 })
  sphere('Pectoralis major (right)', 'superficial', [-.40, .37, .04], [.43, .32, .105], muscle, D.pecMajor, { rotation: [0, 0, -.18] })
  sphere('Pectoralis major (left)', 'superficial', [.40, .37, .04], [.43, .32, .105], muscle, D.pecMajor, { rotation: [0, 0, .18] })
  box('Manubrium of sternum', 'bones', [0, .56, .10], [.31, .34, .15], bone, D.sternum)
  box('Body of sternum', 'bones', [0, .10, .11], [.25, .67, .13], bone, D.sternum)
  sphere('Xiphoid process', 'bones', [0, -.31, .12], [.09, .16, .08], '#d9c9a8', D.sternum, { rotation: [0, 0, -.08] })
  for (const side of [-1, 1]) {
    const S = side < 0 ? 'right' : 'left'
    for (let i = 0; i < 5; i++) {
      const y = .55 - i * .23, x = side * (.33 + i * .025)
      tube(`Rib ${i + 2} (${S})`, 'bones', [[0, y + .06, -.02], [side * .26, y + .02, -.03], [side * .47, y - .04, -.04], [side * .56, y - .15, -.04], [side * .52, y - .27, -.04]], .025, bone, D.rib, 20)
      tube(`Costal cartilage ${i + 2} (${S})`, 'bones', [[side * .49, y - .17, -.02], [side * .34, y - .08, .01], [side * .15, y - .02, .08], [0, y, .09]], .018, '#cfb99a', D.costal, 18)
      sphere(`External intercostal ${i + 2} (${S})`, 'deep', [x, y - .12, -.015], [.19, .075, .022], '#874753', D.intercostal, { rotation: [0, 0, side * -.18] })
    }
    for (let i = 0; i < 3; i++) tube(`Transversus thoracis slip ${i + 1} (${S})`, 'deep', [[0, -.22, -.02], [side * .10, -.05 + i * .10, -.02], [side * .22, .08 + i * .12, -.02]], .022, '#944b56', D.transversus, 14)
  }
  sphere('Right lung (anterior surface)', 'organs', [-.66, .05, -.13], [.31, .71, .18], '#8f5267', D.lungs, { opacity: .60, rotation: [0, 0, -.08] })
  sphere('Left lung (anterior surface)', 'organs', [.66, .05, -.13], [.31, .71, .18], '#8f5267', D.lungs, { opacity: .60, rotation: [0, 0, .08] })
  sphere('Pericardial sac', 'organs', [.04, -.01, .22], [.43, .60, .34], '#d5a0a4', D.pericardium, { opacity: .21, rotation: [0, 0, -.12] })
  sphere('Thymus', 'organs', [0, .72, .12], [.25, .28, .13], '#d694a5', D.thymus, { opacity: .88 })
  sphere('Heart (external surface)', 'organs', [.06, -.03, .38], [.36, .45, .29], '#c8445b', D.heart, { rotation: [0, 0, -.28] })
  sphere('Right atrium', 'organs', [-.20, .17, .50], [.17, .19, .16], '#bb5063', D.ra)
  sphere('Right ventricle', 'organs', [-.13, -.15, .55], [.23, .29, .17], '#d14c5f', D.rv, { rotation: [0, 0, -.18] })
  sphere('Left atrium', 'organs', [.20, .19, .27], [.17, .18, .14], '#a94359', D.la)
  sphere('Left ventricle', 'organs', [.17, -.14, .32], [.22, .30, .16], '#c63e55', D.lv, { rotation: [0, 0, -.25] })
  tube('Ascending aorta and arch', 'arteries', [[.11, .13, .31], [.10, .38, .25], [.10, .67, .15], [.18, .83, -.02], [.34, .89, -.17], [.46, .82, -.19]], .075, '#d8424f', D.aorta, 48)
  tube('Brachiocephalic trunk', 'arteries', [[.06, .84, -.13], [-.05, 1.02, -.15], [-.12, 1.14, -.16]], .034, '#e34b53', D.aorta, 18)
  tube('Left common carotid artery (thoracic part)', 'arteries', [[.22, .84, -.12], [.22, 1.01, -.14], [.22, 1.15, -.14]], .026, '#e34b53', D.aorta, 16)
  tube('Left subclavian artery (thoracic part)', 'arteries', [[.37, .82, -.13], [.49, .96, -.14], [.57, 1.08, -.12]], .026, '#e34b53', D.aorta, 18)
  tube('Pulmonary trunk', 'arteries', [[-.08, -.02, .54], [-.12, .22, .53], [-.11, .44, .40], [-.06, .53, .25]], .065, '#e45d64', D.pulmonary, 28)
  tube('Right pulmonary artery', 'arteries', [[-.09, .43, .38], [-.34, .47, .24], [-.58, .43, .10]], .035, '#dc6268', D.pulmonary, 24)
  tube('Left pulmonary artery', 'arteries', [[-.10, .43, .38], [.16, .48, .24], [.44, .43, .10]], .035, '#dc6268', D.pulmonary, 24)
  tube('Anterior interventricular artery (LAD)', 'arteries', [[.07, .08, .58], [.04, -.12, .72], [.08, -.34, .61], [.12, -.46, .49]], .014, '#f17972', D.coronary, 24)
  tube('Right coronary artery', 'arteries', [[-.24, .12, .56], [-.32, .00, .63], [-.28, -.16, .65], [-.12, -.25, .65]], .014, '#f17972', D.coronary, 20)
  tube('Superior vena cava', 'veins', [[-.36, .90, -.12], [-.31, .64, -.06], [-.29, .39, .02], [-.28, .20, .12]], .062, '#4d82d4', D.svc, 28)
  tube('Right brachiocephalic vein', 'veins', [[-.46, 1.05, -.13], [-.40, .96, -.12], [-.32, .88, -.11], [-.23, .85, -.10]], .033, '#568bdc', D.svc, 18)
  tube('Left brachiocephalic vein', 'veins', [[.44, 1.05, -.13], [.33, .95, -.12], [.14, .87, -.10], [-.13, .85, -.10]], .038, '#568bdc', D.svc, 22)
  tube('Inferior vena cava (thoracic part)', 'veins', [[-.26, -.56, .05], [-.25, -.31, .10], [-.25, -.06, .13]], .053, '#4d82d4', D.ivc, 18)
  for (const side of [-1, 1]) {
    const S = side < 0 ? 'right' : 'left'
    for (let i = 0; i < 2; i++) { const y = .10 + i * .18; tube(`Pulmonary vein ${i + 1} (${S})`, 'veins', [[side * .59, y, -.08], [side * .43, y + .01, .02], [side * .27, y, .16]], .025, '#6d9ce0', D.veins, 18) }
    tube(`Phrenic nerve (${S})`, 'nerves', [[side * .49, 1.10, .12], [side * .44, .80, .20], [side * .39, .49, .29], [side * .37, .12, .38], [side * .33, -.30, .34], [side * .28, -.55, .22]], .012, '#e4cf52', D.phrenic, 30)
    tube(`Vagus nerve (${S})`, 'nerves', [[side * .50, 1.12, -.15], [side * .47, .80, -.18], [side * .43, .50, -.20], [side * .48, .20, -.18], [side * .51, -.18, -.16]], .011, '#cfbd4e', D.vagus, 24)
    for (let i = 0; i < 3; i++) sphere(`Anterior mediastinal lymph node ${i + 1} (${S})`, 'lymphatics', [side * (.28 + (i % 2) * .10), .38 - i * .18, .04], [.045, .032, .035], '#5cc59e', D.nodes)
  }
  tube('Thoracic duct (upper thoracic course)', 'lymphatics', [[.30, -.56, -.27], [.28, -.20, -.28], [.25, .16, -.29], [.19, .48, -.28], [.05, .82, -.24], [.36, 1.10, -.20]], .012, '#55bd99', D.thoracicDuct, 30)
  return { specs: layerSpecs, meshes }
}
