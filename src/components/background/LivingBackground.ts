import * as THREE from 'three';

type LivingBackgroundOptions = { canvas: HTMLCanvasElement; reducedMotion: boolean };
const violet = new THREE.Color(0x8b5cf6);
const purple = new THREE.Color(0x6d28d9);
const iceBlue = new THREE.Color(0x38bdf8);
const lavender = new THREE.Color(0xc4b5fd);
type CircuitPulse = { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; offset: number; speed: number };

export function LivingBackground({ canvas, reducedMotion }: LivingBackgroundOptions) {
  if (reducedMotion) return () => undefined;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 8.5);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.2 : 1.6));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.setClearColor(0x000000, 0);

  const world = new THREE.Group();
  scene.add(world);
  const gyro = new THREE.Group();
  gyro.position.set(2.35, 0.45, -2.6);
  gyro.scale.setScalar(innerWidth < 700 ? 0.78 : 1.1);
  world.add(gyro);
  const wireMaterial = new THREE.MeshBasicMaterial({ color: violet, wireframe: true, transparent: true, opacity: 0.42 });
  const blueWireMaterial = new THREE.MeshBasicMaterial({ color: iceBlue, wireframe: true, transparent: true, opacity: 0.3 });
  gyro.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.62, 3), wireMaterial), new THREE.Mesh(new THREE.SphereGeometry(1.8, 20, 14), blueWireMaterial));
  const ring = (radius: number, material: THREE.Material, rotation: THREE.Euler) => { const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.014, 8, 96), material); mesh.rotation.copy(rotation); gyro.add(mesh); return mesh; };
  const ringA = ring(2.05, new THREE.MeshBasicMaterial({ color: lavender, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending }), new THREE.Euler(1.05, 0.25, 0.15));
  const ringB = ring(2.34, new THREE.MeshBasicMaterial({ color: iceBlue, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending }), new THREE.Euler(0.35, 0.9, 0.65));
  const ringC = ring(1.94, new THREE.MeshBasicMaterial({ color: purple, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending }), new THREE.Euler(0.2, 0.15, 1.15));

  const circuitPulses: CircuitPulse[] = [];
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    const y = Math.sin(angle) * 1.05;
    const z = Math.cos(angle) * 0.95;
    const points = [new THREE.Vector3(-3.3, y, z), new THREE.Vector3(-2.7, y, z), new THREE.Vector3(-2.25, y + (index % 2 ? 0.16 : -0.16), z + 0.08), new THREE.Vector3(-1.75, y + (index % 2 ? 0.16 : -0.16), z + 0.08), new THREE.Vector3(-1.3, y * 0.72, z * 0.72)];
    const curve = new THREE.CatmullRomCurve3(points);
    gyro.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(28)), new THREE.LineBasicMaterial({ color: index % 2 ? iceBlue : violet, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending })));
    points.slice(0, -1).forEach((point, nodeIndex) => { const node = new THREE.Mesh(new THREE.SphereGeometry(nodeIndex === 0 ? 0.035 : 0.022, 8, 8), new THREE.MeshBasicMaterial({ color: nodeIndex % 2 ? lavender : iceBlue, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })); node.position.copy(point); gyro.add(node); });
    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshBasicMaterial({ color: lavender, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending }));
    gyro.add(pulse);
    circuitPulses.push({ mesh: pulse, curve, offset: index / 6, speed: 0.055 + index * 0.004 });
  }

  const network = new THREE.Group();
  world.add(network);
  const networkNodes: { mesh: THREE.Mesh; base: THREE.Vector3; phase: number }[] = [];
  const networkPoints = [new THREE.Vector3(-4.4, 2.25, -1.2), new THREE.Vector3(-3.1, 1.35, -1.4), new THREE.Vector3(-4.1, -0.35, -1.1), new THREE.Vector3(-2.8, -1.75, -1.6), new THREE.Vector3(0.1, 2.35, -2.2), new THREE.Vector3(4.25, -1.65, -2.2)];
  networkPoints.forEach((point, index) => { const node = new THREE.Mesh(new THREE.SphereGeometry(index % 2 ? 0.045 : 0.06, 10, 10), new THREE.MeshBasicMaterial({ color: index % 2 ? iceBlue : lavender, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })); node.position.copy(point); network.add(node); networkNodes.push({ mesh: node, base: point.clone(), phase: index * 0.8 }); });
  [[0, 1], [1, 2], [1, 4], [2, 3], [3, 5], [4, 5]].forEach(([from, to], index) => { network.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([networkPoints[from], networkPoints[to]]), new THREE.LineBasicMaterial({ color: index % 2 ? iceBlue : violet, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending }))); });

  const particleCount = innerWidth < 700 ? 260 : 620;
  const positions = new Float32Array(particleCount * 3);
  for (let index = 0; index < particleCount; index += 1) { positions[index * 3] = (Math.random() - 0.5) * 17; positions[index * 3 + 1] = (Math.random() - 0.5) * 11; positions[index * 3 + 2] = (Math.random() - 0.5) * 8; }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particles = new THREE.Points(particleGeometry, new THREE.PointsMaterial({ color: lavender, size: innerWidth < 700 ? 0.035 : 0.026, transparent: true, opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending }));
  world.add(particles);

  const mouse = new THREE.Vector2();
  let active = true; let frame = 0;
  const startedAt = performance.now();
  const onPointerMove = (event: PointerEvent) => { mouse.x = (event.clientX / innerWidth - 0.5) * 2; mouse.y = (event.clientY / innerHeight - 0.5) * 2; };
  const onVisibility = () => { active = document.visibilityState === 'visible'; };
  const onResize = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.2 : 1.6)); renderer.setSize(innerWidth, innerHeight, false); gyro.scale.setScalar(innerWidth < 700 ? 0.78 : 1.1); };
  addEventListener('pointermove', onPointerMove, { passive: true }); addEventListener('resize', onResize); document.addEventListener('visibilitychange', onVisibility);

  const animate = () => {
    frame = requestAnimationFrame(animate); if (!active) return;
    const time = (performance.now() - startedAt) / 1000;
    gyro.rotation.y = time * 0.095 + mouse.x * 0.08; gyro.rotation.x = Math.sin(time * 0.16) * 0.035 + mouse.y * 0.04;
    ringA.rotation.z = time * 0.18; ringB.rotation.y = -time * 0.14; ringC.rotation.x = time * 0.12;
    circuitPulses.forEach(({ mesh, curve, offset, speed }) => { mesh.position.copy(curve.getPoint((time * speed + offset) % 1)); });
    networkNodes.forEach(({ mesh, base, phase }) => { mesh.position.set(base.x + Math.sin(time * 0.22 + phase) * 0.08, base.y + Math.cos(time * 0.26 + phase) * 0.08, base.z); });
    network.rotation.y = mouse.x * 0.025 + time * 0.012; network.rotation.x = mouse.y * 0.018;
    particles.rotation.y = time * 0.008; particles.rotation.x = Math.sin(time * 0.08) * 0.03;
    world.position.x += (mouse.x * 0.14 - world.position.x) * 0.025; world.position.y += (-mouse.y * 0.08 - world.position.y) * 0.025;
    camera.lookAt(0.3, 0, -1.5); renderer.render(scene, camera);
  };
  animate();
  return () => { cancelAnimationFrame(frame); removeEventListener('pointermove', onPointerMove); removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', onVisibility); scene.traverse(object => { const mesh = object as THREE.Mesh; mesh.geometry?.dispose(); const material = mesh.material; if (Array.isArray(material)) material.forEach(item => item.dispose()); else material?.dispose(); }); renderer.dispose(); };
}
