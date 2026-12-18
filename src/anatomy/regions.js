// Add regions here. Each region's load() returns { specs, meshes }.
// - Procedural regions (like the heart) build meshes in code.
// - Licensed models: put region.glb + region.json in public/models/ and use loadGlb().
//   region.json maps each mesh name in the .glb to: { layer, ta, course, supply, clinical }
//   and may define "layers": [{ id, label, color, offset: [x,y,z] }]. See public/models/README.md.
const glb = (id, name, system, enabled = false) => ({ id, name, system, kind: 'glb', enabled, load: () => loadGlb(`/models/${id}.glb`, `/models/${id}.json`) })
const ALL = [
  { id: 'heart', name: 'Heart & anterior mediastinum', system: 'Thorax', kind: 'procedural', load: async () => (await import('./heart.js')).buildHeart() },
  glb('head-neck', 'Head & neck', 'Head and neck'), glb('thorax', 'Thorax', 'Thorax'), glb('abdomen', 'Abdomen', 'Abdomen'),
  glb('pelvis', 'Pelvis & perineum', 'Pelvis'), glb('upper-limb', 'Upper limb', 'Limbs'), glb('lower-limb', 'Lower limb', 'Limbs'),
  glb('skeleton', 'Skeleton', 'Bones'), glb('muscles', 'Muscular system', 'Muscles'), glb('nervous', 'Nervous system', 'Nerves'), glb('vessels', 'Blood vessels', 'Cardiovascular'),
]
// Regions without a model stay hidden. When public/models/<id>.glb exists, pass true as the 4th argument above.
export const REGIONS = ALL.filter(r => r.kind === 'procedural' || r.enabled)

export async function loadGlb(glbUrl, metaUrl) {
  const [{ GLTFLoader }, THREE, meta] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three'), fetch(metaUrl).then(r => r.json())])
  const gltf = await new GLTFLoader().loadAsync(glbUrl)
  const meshes = []
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse(o => {
    if (!o.isMesh || !meta.structures?.[o.name]) return
    const s = meta.structures[o.name]
    const m = new THREE.Mesh(o.geometry, new THREE.MeshPhysicalMaterial({ color: o.material.color, roughness: .45, metalness: 0, clearcoat: .2, clearcoatRoughness: .5 }))
    o.matrixWorld.decompose(m.position, m.quaternion, m.scale)
    m.userData = { name: s.name || o.name, layer: s.layer, details: { ta: s.ta || '', course: s.course || '', supply: s.supply || '', clinical: s.clinical || '' } }
    meshes.push(m)
  })
  return { specs: meta.layers, meshes }
}
