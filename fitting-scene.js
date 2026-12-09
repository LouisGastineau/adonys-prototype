import * as THREE from './vendor/three.module.js';

// The avatar is deliberately stylised: dimensions guide its silhouette, not a fit prediction.
export function createFittingScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-label', 'Mannequin 3D portant le t-shirt choisi');
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.style.touchAction = 'pan-y';
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
  const subject = new THREE.Group();
  scene.add(subject);
  scene.add(new THREE.HemisphereLight(0xfffaf3, 0x746456, 2.5));
  const key = new THREE.DirectionalLight(0xffffff, 3);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe4eaff, 2);
  rim.position.set(3, 3, -3);
  scene.add(rim);

  const skin = new THREE.MeshStandardMaterial({ color: 0xcbbca8, roughness: 0.7 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x561c24, roughness: 0.92, side: THREE.DoubleSide });
  const seam = new THREE.MeshStandardMaterial({ color: 0x42161c, roughness: 1, side: THREE.DoubleSide });
  const baseMaterial = new THREE.MeshStandardMaterial({ color: 0xe6ded3, roughness: 1 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.55, 0.035, 80), baseMaterial);
  base.position.y = -0.025;
  scene.add(base);
  let distance = 3.7;
  let current = { stature: 175, chest: 96, waist: 80, hips: 98, fit: 'regular', color: '#561c24' };
  let disposed = false;
  let drag = null;

  function draw() {
    if (disposed) return;
    camera.position.set(0, 1.05, distance);
    camera.lookAt(0, 0.96, 0);
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    // Keep the full silhouette visible in portrait as well as landscape panels.
    camera.fov = camera.aspect < 0.65 ? 39 : 32;
    camera.updateProjectionMatrix();
    draw();
  }

  function mesh(geometry, material, position, scale) {
    const object = new THREE.Mesh(geometry, material);
    if (position) object.position.set(...position);
    if (scale) object.scale.set(...scale);
    subject.add(object);
    return object;
  }

  function ellipsoid(position, scale) {
    return mesh(new THREE.SphereGeometry(1, 32, 24), skin, position, scale);
  }

  function segment(start, end, topRadius, bottomRadius, material, open = false) {
    const a = new THREE.Vector3(...start);
    const b = new THREE.Vector3(...end);
    const vector = b.clone().sub(a);
    const object = mesh(new THREE.CylinderGeometry(bottomRadius, topRadius, vector.length(), 40, 1, open), material);
    object.position.copy(a.add(b).multiplyScalar(0.5));
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vector.normalize());
    return object;
  }

  // Each ring is [height, half-width, half-depth]. Smooth interpolation avoids hard torso bands.
  function loft(rings, material) {
    const vertices = [];
    const indices = [];
    const around = 64;
    const rows = (rings.length - 1) * 8;
    for (let row = 0; row <= rows; row++) {
      const interval = Math.min(rings.length - 2, Math.floor(row / 8));
      const t = (row - interval * 8) / 8;
      const blend = t * t * (3 - 2 * t);
      const a = rings[interval];
      const b = rings[interval + 1];
      const p = { y: a[0] + (b[0] - a[0]) * t, x: a[1] + (b[1] - a[1]) * blend, z: a[2] + (b[2] - a[2]) * blend };
      for (let column = 0; column <= around; column++) {
        const angle = column / around * Math.PI * 2;
        vertices.push(Math.cos(angle) * p.x, p.y, Math.sin(angle) * p.z);
        if (row < rows && column < around) {
          const a = row * (around + 1) + column;
          const b = a + around + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return mesh(geometry, material);
  }

  // Approximate an ellipse perimeter with a constant depth/width ratio.
  const radius = cm => cm / 100 / (Math.PI * (3 * 1.62 - Math.sqrt((3 + 0.62) * (1 + 3 * 0.62))));
  const bounded = (value, min, max, fallback) => Number.isFinite(Number(value)) ? Math.min(max, Math.max(min, Number(value))) : fallback;

  function update(values = {}) {
    current = { ...current, ...values };
    current.stature = bounded(current.stature, 150, 200, 175);
    current.chest = bounded(current.chest, 75, 130, 96);
    current.waist = bounded(current.waist, 60, 125, 80);
    current.hips = bounded(current.hips, 75, 135, 98);
    if (!['slim', 'regular', 'oversize'].includes(current.fit)) current.fit = 'regular';
    for (const child of [...subject.children]) {
      child.geometry.dispose();
      subject.remove(child);
    }
    const height = current.stature / 175;
    // Circumferences remain independent of stature; only vertical dimensions scale.
    const chest = radius(current.chest);
    const waist = radius(current.waist);
    const hips = radius(current.hips);
    const shoulder = Math.max(chest * 0.93, 0.19);
    const armRadius = 0.043 + (current.chest - 75) * 0.0003;
    const y = n => n * height;
    loft([[y(0.83), hips * 0.83, hips * 0.57], [y(0.94), hips, hips * 0.62], [y(1.11), waist, waist * 0.62], [y(1.32), chest, chest * 0.62], [y(1.43), shoulder, chest * 0.57], [y(1.49), 0.065, 0.055]], skin);
    segment([0, y(1.45), 0], [0, y(1.57), 0], 0.057, 0.054, skin);
    ellipsoid([0, y(1.65), 0], [0.087, y(0.112), 0.09]);
    // Small neutral nose gives a readable front without facial details.
    ellipsoid([0, y(1.65), 0.083], [0.015, y(0.023), 0.017]);
    for (const side of [-1, 1]) {
      const legX = side * hips * 0.48;
      const thigh = Math.min(0.105, hips * 0.43);
      ellipsoid([legX, y(0.81), 0], [thigh, y(0.14), thigh]);
      segment([legX, y(0.83), 0], [legX, y(0.48), 0], thigh, 0.057, skin);
      ellipsoid([legX, y(0.47), 0], [0.057, y(0.06), 0.057]);
      segment([legX, y(0.46), 0], [legX, y(0.10), 0], 0.055, 0.034, skin);
      ellipsoid([legX, y(0.055), 0.035], [0.05, y(0.05), 0.105]);
      // The arms stay outside even a broad waist, avoiding mannequin intersections.
      const armX = Math.max(shoulder, waist, hips) + armRadius * 0.55;
      const start = [side * armX, y(1.42), 0];
      const elbow = [side * (armX + 0.115), y(1.13), 0];
      const wrist = [side * (armX + 0.19), y(0.88), 0];
      ellipsoid(start, [armRadius * 1.1, y(armRadius * 1.1), armRadius * 1.1]);
      segment(start, elbow, armRadius, armRadius * 0.8, skin);
      ellipsoid(elbow, [armRadius * 0.8, y(armRadius * 0.85), armRadius * 0.8]);
      segment(elbow, wrist, armRadius * 0.8, 0.026, skin);
      ellipsoid([wrist[0] + side * 0.012, y(0.835), 0], [0.031, y(0.065), 0.024]);
    }

    cloth.color.set(/^#[0-9a-f]{6}$/i.test(current.color) ? current.color : '#561c24');
    seam.color.copy(cloth.color).multiplyScalar(0.84);
    const options = { slim: [0.015, 0, 0.18], regular: [0.035, 0.025, 0.21], oversize: [0.07, 0.065, 0.26] }[current.fit];
    const [ease, extraLength, sleeveLength] = options;
    const hemY = y(0.94 - extraLength);
    const shirtChest = chest + ease;
    const shirtWaist = current.fit === 'slim' ? waist + ease : Math.max(waist + ease, shirtChest * 0.96);
    const shirtHip = Math.max(hips + ease, current.fit === 'slim' ? hips : shirtChest);
    const armX = Math.max(shoulder, waist, hips) + armRadius * 0.55;
    const shirtShoulder = Math.max(shoulder + ease, armX + armRadius * 0.6);
    const shirtRings = [[hemY, shirtHip, hips * 0.62 + ease]];
    if (extraLength > 0) shirtRings.push([y(0.94), shirtHip, hips * 0.62 + ease]);
    shirtRings.push([y(1.11), shirtWaist, waist * 0.62 + ease], [y(1.32), shirtChest, chest * 0.62 + ease], [y(1.43), shirtShoulder, chest * 0.57 + ease], [y(1.49), 0.075, 0.064]);
    loft(shirtRings, cloth);
    loft([[hemY, shirtHip + 0.001, hips * 0.62 + ease + 0.001], [hemY + y(0.012), shirtHip + 0.001, hips * 0.62 + ease + 0.001]], seam);
    loft([[y(1.482), 0.081, 0.070], [y(1.498), 0.072, 0.062]], seam);
    for (const side of [-1, 1]) {
      const start = [side * (armX - 0.025), y(1.43), 0];
      const end = [side * (armX + sleeveLength * 0.4), y(1.43 - sleeveLength), 0];
      const sleeveRadius = armRadius + ease * 0.6 + 0.014;
      segment(start, end, sleeveRadius * 1.18, sleeveRadius, cloth, true);
      const trimStart = [end[0] - side * 0.004, end[1] + y(0.012), 0];
      segment(trimStart, end, sleeveRadius + 0.001, sleeveRadius + 0.001, seam, true);
    }
    container.dataset.fit = current.fit;
    container.dataset.stature = String(current.stature);
    container.dataset.chest = String(current.chest);
    container.dataset.waist = String(current.waist);
    container.dataset.hips = String(current.hips);
    container.dataset.color = current.color;
    draw();
  }

  function setView(view) {
    subject.rotation.y = ({ front: 0, back: Math.PI, side: Math.PI / 2, reset: 0 })[view] ?? 0;
    if (view === 'reset') distance = 3.7;
    container.dataset.view = view;
    draw();
  }
  function zoom(delta) {
    distance = Math.min(5.2, Math.max(2.6, distance + delta));
    container.dataset.zoom = String(distance);
    draw();
  }
  function pointerDown(event) {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX };
    renderer.domElement.setPointerCapture(event.pointerId);
  }
  function pointerMove(event) {
    if (!drag || drag.id !== event.pointerId) return;
    subject.rotation.y += (event.clientX - drag.x) * 0.01;
    drag.x = event.clientX;
    container.dataset.view = 'custom';
    draw();
  }
  function pointerUp() { drag = null; }
  function wheel(event) {
    event.preventDefault();
    zoom(Math.sign(event.deltaY) * 0.15);
  }
  renderer.domElement.addEventListener('pointerdown', pointerDown);
  renderer.domElement.addEventListener('pointermove', pointerMove);
  renderer.domElement.addEventListener('pointerup', pointerUp);
  renderer.domElement.addEventListener('pointercancel', pointerUp);
  renderer.domElement.addEventListener('wheel', wheel, { passive: false });
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  update();
  resize();
  container.dataset.ready = 'true';

  function dispose() {
    disposed = true;
    observer.disconnect();
    renderer.domElement.removeEventListener('pointerdown', pointerDown);
    renderer.domElement.removeEventListener('pointermove', pointerMove);
    renderer.domElement.removeEventListener('pointerup', pointerUp);
    renderer.domElement.removeEventListener('pointercancel', pointerUp);
    renderer.domElement.removeEventListener('wheel', wheel);
    scene.traverse(object => { if (object.geometry) object.geometry.dispose(); });
    for (const material of [skin, cloth, seam, baseMaterial]) material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    delete container.dataset.ready;
  }
  return { update, setView, zoom, dispose };
}
