import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Site-wide Three.js atmosphere. Kept as a single transparent WebGL layer so
 * every route shares the same cinematic 3D world without changing page flows.
 */
export const ThreeBackdrop = () => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
    } catch {
      return; // Gracefully retain the normal site if WebGL is unavailable.
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 17);

    const world = new THREE.Group();
    scene.add(world);

    const particleCount = window.innerWidth < 700 ? 420 : 850;
    const positions = new Float32Array(particleCount * 3);
    const phases = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 24;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: 0xff5578, size: 0.055, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    world.add(particles);

    const rings = new THREE.Group();
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xe83e68, wireframe: true, transparent: true, opacity: 0.16,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const ringOne = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.012, 8, 180), ringMaterial);
    ringOne.rotation.set(0.82, 0.2, -0.35);
    rings.add(ringOne);
    const ringTwo = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.009, 8, 180), ringMaterial.clone());
    ringTwo.rotation.set(1.15, -0.55, 0.4);
    rings.add(ringTwo);
    rings.position.set(7.8, -1.2, -5);
    world.add(rings);

    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.15, 1),
      new THREE.MeshBasicMaterial({ color: 0x9e2448, wireframe: true, transparent: true, opacity: 0.12 })
    );
    core.position.set(-8.5, 2.2, -7);
    world.add(core);

    const glow = new THREE.PointLight(0xf13e69, 2.2, 24);
    glow.position.set(-7, 4, 2);
    scene.add(glow);
    scene.add(new THREE.AmbientLight(0xffffff, 0.45));

    const pointer = new THREE.Vector2(0, 0);
    const target = new THREE.Vector2(0, 0);
    const onPointerMove = (event: PointerEvent) => {
      target.x = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 1.2;
      target.y = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * -0.8;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    let frame = 0;
    let raf = 0;
    const clock = new THREE.Clock();
    const render = () => {
      raf = window.requestAnimationFrame(render);
      const elapsed = clock.getElapsedTime();
      pointer.lerp(target, 0.025);
      world.rotation.y = pointer.x * 0.12 + (reducedMotion ? 0 : elapsed * 0.012);
      world.rotation.x = pointer.y * 0.08;
      rings.rotation.z = reducedMotion ? 0 : elapsed * 0.018;
      core.rotation.y = reducedMotion ? 0 : elapsed * 0.055;
      core.rotation.x = reducedMotion ? 0 : elapsed * 0.025;
      glow.position.x = -7 + Math.sin(elapsed * 0.22) * 1.4;
      const attribute = particleGeometry.getAttribute('position') as THREE.BufferAttribute;
      if (!reducedMotion) {
        for (let i = 0; i < particleCount; i += 1) {
          attribute.array[i * 3 + 1] = positions[i * 3 + 1] + Math.sin(elapsed * 0.18 + phases[i]) * 0.18;
        }
        attribute.needsUpdate = true;
      }
      renderer.render(scene, camera);
      frame += 1;
    };
    render();

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      particleGeometry.dispose();
      particleMaterial.dispose();
      ringOne.geometry.dispose();
      ringTwo.geometry.dispose();
      ringMaterial.dispose();
      (ringTwo.material as THREE.Material).dispose();
      core.geometry.dispose();
      (core.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="rr-three-backdrop" aria-hidden="true" />;
};
