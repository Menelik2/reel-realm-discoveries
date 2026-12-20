import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Site-wide Three.js atmosphere shared by every route.
 * Transparent WebGL layer behind UI — never intercepts clicks.
 */
export const ThreeBackdrop = () => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 700;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isMobile,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.setAttribute('aria-hidden', 'true');
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 0.4, 16);

    const world = new THREE.Group();
    scene.add(world);

    // Floating particle field
    const particleCount = isMobile ? 380 : 980;
    const positions = new Float32Array(particleCount * 3);
    const phases = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 26;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 28;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: 0xff5578,
      size: isMobile ? 0.05 : 0.06,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    world.add(particles);

    // Secondary cool particles for depth
    const coolCount = isMobile ? 160 : 360;
    const coolPos = new Float32Array(coolCount * 3);
    for (let i = 0; i < coolCount; i += 1) {
      coolPos[i * 3] = (Math.random() - 0.5) * 42;
      coolPos[i * 3 + 1] = (Math.random() - 0.5) * 28;
      coolPos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 4;
    }
    const coolGeo = new THREE.BufferGeometry();
    coolGeo.setAttribute('position', new THREE.Float32BufferAttribute(coolPos, 3));
    const coolMat = new THREE.PointsMaterial({
      color: 0x5b8cff,
      size: 0.04,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    world.add(new THREE.Points(coolGeo, coolMat));

    // Orbital rings
    const rings = new THREE.Group();
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xe83e68,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ringOne = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.014, 8, 200), ringMaterial);
    ringOne.rotation.set(0.82, 0.2, -0.35);
    rings.add(ringOne);
    const ringTwo = new THREE.Mesh(
      new THREE.TorusGeometry(7.4, 0.01, 8, 200),
      ringMaterial.clone(),
    );
    ringTwo.rotation.set(1.15, -0.55, 0.4);
    rings.add(ringTwo);
    const ringThree = new THREE.Mesh(
      new THREE.TorusGeometry(9.2, 0.008, 8, 160),
      new THREE.MeshBasicMaterial({
        color: 0x6a8cff,
        wireframe: true,
        transparent: true,
        opacity: 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    ringThree.rotation.set(0.4, 0.9, -0.2);
    rings.add(ringThree);
    rings.position.set(7.2, -0.8, -5);
    world.add(rings);

    // Wireframe cores
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.2, 1),
      new THREE.MeshBasicMaterial({
        color: 0x9e2448,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      }),
    );
    core.position.set(-8.2, 2.0, -7);
    world.add(core);

    const core2 = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.35, 0),
      new THREE.MeshBasicMaterial({
        color: 0x4a6cff,
        wireframe: true,
        transparent: true,
        opacity: 0.12,
      }),
    );
    core2.position.set(5.5, 4.2, -9);
    world.add(core2);

    // Soft floor plane for depth cue
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 64),
      new THREE.MeshBasicMaterial({
        color: 0xff2d55,
        transparent: true,
        opacity: 0.035,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -6.5;
    world.add(floor);

    const glow = new THREE.PointLight(0xf13e69, 2.4, 28);
    glow.position.set(-7, 4, 2);
    scene.add(glow);
    const glow2 = new THREE.PointLight(0x4a7cff, 1.4, 22);
    glow2.position.set(6, -2, 3);
    scene.add(glow2);
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));

    const pointer = new THREE.Vector2(0, 0);
    const target = new THREE.Vector2(0, 0);
    const onPointerMove = (event: PointerEvent) => {
      target.x = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 1.35;
      target.y = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * -0.9;
    };
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize);

    let raf = 0;
    const clock = new THREE.Clock();
    const render = () => {
      raf = window.requestAnimationFrame(render);
      const elapsed = clock.getElapsedTime();
      pointer.lerp(target, 0.03);

      world.rotation.y = pointer.x * 0.14 + (reducedMotion ? 0 : elapsed * 0.014);
      world.rotation.x = pointer.y * 0.09;
      rings.rotation.z = reducedMotion ? 0 : elapsed * 0.02;
      rings.rotation.y = reducedMotion ? 0 : elapsed * 0.008;
      core.rotation.y = reducedMotion ? 0 : elapsed * 0.06;
      core.rotation.x = reducedMotion ? 0 : elapsed * 0.028;
      core2.rotation.y = reducedMotion ? 0 : -elapsed * 0.07;
      core2.rotation.z = reducedMotion ? 0 : elapsed * 0.04;
      floor.rotation.z = reducedMotion ? 0 : elapsed * 0.01;

      glow.position.x = -7 + Math.sin(elapsed * 0.22) * 1.6;
      glow2.position.y = -2 + Math.cos(elapsed * 0.18) * 1.2;

      const attribute = particleGeometry.getAttribute('position') as THREE.BufferAttribute;
      if (!reducedMotion) {
        for (let i = 0; i < particleCount; i += 1) {
          attribute.array[i * 3 + 1] =
            positions[i * 3 + 1] + Math.sin(elapsed * 0.2 + phases[i]) * 0.2;
        }
        attribute.needsUpdate = true;
      }

      camera.position.x = pointer.x * 0.6;
      camera.position.y = 0.4 + pointer.y * 0.35;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    render();

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      particleGeometry.dispose();
      particleMaterial.dispose();
      coolGeo.dispose();
      coolMat.dispose();
      ringOne.geometry.dispose();
      ringTwo.geometry.dispose();
      ringThree.geometry.dispose();
      ringMaterial.dispose();
      (ringTwo.material as THREE.Material).dispose();
      (ringThree.material as THREE.Material).dispose();
      core.geometry.dispose();
      (core.material as THREE.Material).dispose();
      core2.geometry.dispose();
      (core2.material as THREE.Material).dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={hostRef} className="rr-three-backdrop" aria-hidden="true" />;
};
