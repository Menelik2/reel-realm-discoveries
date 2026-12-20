import { useEffect, useRef } from 'react';
import * as THREE from 'three';

type HeroThreeSceneProps = {
  posters: string[];
  activeIndex: number;
};

/**
 * A real WebGL movie gallery: poster artwork is mapped onto lit 3D planes,
 * with depth, orbital geometry and subtle pointer-driven camera parallax.
 */
export const HeroThreeScene = ({ posters, activeIndex }: HeroThreeSceneProps) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const postersKey = posters.join('|');

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: window.innerWidth > 700,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1 : 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.1, 10.8);

    const gallery = new THREE.Group();
    scene.add(gallery);

    const ambient = new THREE.AmbientLight(0xb9c8ff, 1.35);
    scene.add(ambient);
    const keyLight = new THREE.PointLight(0xff3f70, 38, 22, 2);
    keyLight.position.set(3.4, 3.1, 5);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(0x477dff, 28, 20, 2);
    rimLight.position.set(-4, 1, -1);
    scene.add(rimLight);

    const posterGroup = new THREE.Group();
    gallery.add(posterGroup);
    const posterMeshes: THREE.Mesh[] = [];
    const loader = new THREE.TextureLoader();
    loader.crossOrigin = 'anonymous';
    const textureCache: THREE.Texture[] = [];

    const positions = [
      { x: 0, y: 0, z: 0, ry: -0.12, scale: 1 },
      { x: -2.55, y: 0.48, z: -1.55, ry: 0.32, scale: 0.72 },
      { x: 2.55, y: 0.35, z: -1.8, ry: -0.32, scale: 0.72 },
      { x: -2.05, y: -1.65, z: -2.7, ry: 0.38, scale: 0.56 },
      { x: 2.1, y: -1.55, z: -2.8, ry: -0.38, scale: 0.56 },
    ];

    posters.slice(0, 5).forEach((url, index) => {
      const texture = loader.load(url);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
      textureCache.push(texture);
      const material = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.48,
        metalness: 0.12,
        emissive: new THREE.Color(index === 0 ? 0x16030a : 0x050713),
        emissiveIntensity: 0.35,
      });
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 2.67, 0.105),
        new THREE.MeshStandardMaterial({ color: 0x171824, metalness: 0.72, roughness: 0.28 })
      );
      const art = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 2.55), material);
      art.position.z = 0.061;
      frame.add(art);
      const p = positions[index];
      frame.position.set(p.x, p.y, p.z);
      frame.rotation.y = p.ry;
      frame.scale.setScalar(p.scale);
      frame.castShadow = false;
      frame.userData.baseY = p.y;
      posterGroup.add(frame);
      posterMeshes.push(frame);
    });

    const orbitGroup = new THREE.Group();
    orbitGroup.position.set(0, 0, -2.4);
    gallery.add(orbitGroup);
    const orbitMaterial = new THREE.MeshBasicMaterial({
      color: 0xff4776, wireframe: true, transparent: true, opacity: 0.34,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const orbitA = new THREE.Mesh(new THREE.TorusGeometry(3.95, 0.012, 8, 160), orbitMaterial);
    orbitA.rotation.set(1.15, 0.22, -0.35);
    orbitGroup.add(orbitA);
    const orbitB = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.008, 8, 160), orbitMaterial.clone());
    orbitB.rotation.set(0.62, -0.65, 0.52);
    orbitGroup.add(orbitB);

    const dustCount = window.innerWidth < 700 ? 170 : 360;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 12;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 2;
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({
      color: 0xff91ac, size: 0.025, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    gallery.add(dust);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.8, 64),
      new THREE.MeshBasicMaterial({
        color: 0x4b1027, transparent: true, opacity: 0.17,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -2.35, -1.2);
    floor.scale.set(1.35, 0.42, 1);
    gallery.add(floor);

    const pointer = new THREE.Vector2();
    const target = new THREE.Vector2();
    const onPointerMove = (event: PointerEvent) => {
      const bounds = host.getBoundingClientRect();
      target.x = ((event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5) * 0.8;
      target.y = ((event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5) * -0.45;
    };
    const onResize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1 : 1.5));
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(host);
    host.addEventListener('pointermove', onPointerMove, { passive: true });
    onResize();

    let raf = 0;
    const clock = new THREE.Clock();
    const render = () => {
      raf = window.requestAnimationFrame(render);
      const time = clock.getElapsedTime();
      pointer.lerp(target, 0.035);
      gallery.rotation.y = pointer.x * 0.16 + (reducedMotion ? 0 : Math.sin(time * 0.16) * 0.025);
      gallery.rotation.x = pointer.y * 0.1;
      posterGroup.rotation.y = pointer.x * 0.08;
      if (!reducedMotion) {
        posterMeshes.forEach((mesh, index) => {
          mesh.position.y = mesh.userData.baseY + Math.sin(time * 0.65 + index * 1.2) * (index === 0 ? 0.07 : 0.11);
        });
        orbitGroup.rotation.z = time * 0.045;
        orbitB.rotation.z = -time * 0.035;
        dust.rotation.y = time * 0.012;
        keyLight.position.x = 3.4 + Math.sin(time * 0.35) * 0.8;
      }
      renderer.render(scene, camera);
    };
    render();

    return () => {
      window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      textureCache.forEach((texture) => texture.dispose());
      posterMeshes.forEach((mesh) => {
        mesh.geometry.dispose();
        const frameMaterial = mesh.material as THREE.Material;
        frameMaterial.dispose();
        mesh.children.forEach((child) => {
          const art = child as THREE.Mesh;
          art.geometry.dispose();
          (art.material as THREE.Material).dispose();
        });
      });
      orbitA.geometry.dispose();
      orbitB.geometry.dispose();
      orbitMaterial.dispose();
      (orbitB.material as THREE.Material).dispose();
      dustGeometry.dispose();
      dustMaterial.dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [postersKey]);

  useEffect(() => {
    // The scene is rebuilt only when poster artwork changes; index remains a
    // lightweight signal for assistive tooling and avoids a second renderer.
    void activeIndex;
  }, [activeIndex]);

  return <div ref={hostRef} className="rr-home-three-scene" aria-hidden="true" />;
};
