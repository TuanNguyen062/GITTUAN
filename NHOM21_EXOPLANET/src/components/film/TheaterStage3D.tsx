import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createHuman3D, disposeHuman3D, type Human3DGroup } from '../../services/nexusHuman3d';

export type TheaterActorId = 'chairman' | 'director' | 'tech' | 'ai';

interface TheaterStage3DProps {
  chapterNumber: number;
  activeSpeaker: string | null;
  isPlaying: boolean;
}

interface ActorSpec {
  id: TheaterActorId;
  name: string;
  targetX: number;
  targetZ: number;
  baseRotY: number;
  startOffsetX: number;
  visible: boolean;
}

function resolveSpeakerActorId(speaker: string | null): TheaterActorId | null {
  if (!speaker) return null;
  const s = speaker.toUpperCase();
  if (s.includes('NEXUS AI')) return 'ai';
  if (s.includes('MINH KHANG') || s.includes('CHỦ TỊCH')) return 'chairman';
  if (s.includes('HOÀNG NAM') || s.includes('GIÁM ĐỐC')) return 'director';
  if (s.includes('BẢO LINH') || s.includes('TRƯỞNG NHÓM') || s.includes('GIA LINH')) return 'tech';
  return null;
}

function getChapterStaging(chapterNumber: number): Record<TheaterActorId, ActorSpec> {
  // Position actors cleanly on the left and right wings of the widescreen stage
  // so they act out each chapter naturally while keeping center visuals & subtitles clear.
  const presets: Record<number, TheaterActorId[]> = {
    1: ['ai', 'chairman'],
    2: ['chairman', 'director'],
    3: ['chairman', 'ai'],
    4: ['director', 'tech'],
    5: ['tech', 'ai'],
    6: ['ai', 'tech'],
    7: ['tech', 'director', 'ai'],
    8: ['ai', 'chairman', 'director'],
    9: ['director', 'chairman'],
    10: ['chairman', 'director', 'tech', 'ai'],
    11: ['ai', 'tech', 'director'],
    12: ['chairman', 'director', 'tech', 'ai'],
  };

  const cast = presets[chapterNumber] ?? ['chairman', 'ai'];

  const slotsByCount: Record<number, Array<{ x: number; z: number; rotY: number }>> = {
    2: [
      { x: -2.6, z: 0.4, rotY: 0.36 },
      { x: 2.6, z: 0.4, rotY: -0.36 },
    ],
    3: [
      { x: -3.0, z: 0.25, rotY: 0.42 },
      { x: 3.0, z: 0.25, rotY: -0.42 },
      { x: -1.65, z: -0.55, rotY: 0.22 },
    ],
    4: [
      { x: -3.25, z: 0.35, rotY: 0.42 },
      { x: -1.9, z: -0.45, rotY: 0.24 },
      { x: 1.9, z: -0.45, rotY: -0.24 },
      { x: 3.25, z: 0.35, rotY: -0.42 },
    ],
  };

  const slots = slotsByCount[cast.length] ?? slotsByCount[2];
  const ids: TheaterActorId[] = ['chairman', 'director', 'tech', 'ai'];
  const result = {} as Record<TheaterActorId, ActorSpec>;

  ids.forEach((id) => {
    const idx = cast.indexOf(id);
    if (idx === -1) {
      result[id] = {
        id,
        name: id,
        targetX: id === 'chairman' || id === 'director' ? -5.8 : 5.8,
        targetZ: -0.5,
        baseRotY: 0,
        startOffsetX: 0,
        visible: false,
      };
    } else {
      const slot = slots[idx];
      result[id] = {
        id,
        name: id,
        targetX: slot.x,
        targetZ: slot.z,
        baseRotY: slot.rotY,
        startOffsetX: slot.x < 0 ? -1.1 : 1.1,
        visible: true,
      };
    }
  });

  return result;
}

export const TheaterStage3D: React.FC<TheaterStage3DProps> = ({
  chapterNumber,
  activeSpeaker,
  isPlaying,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    chapterNumber,
    activeSpeaker,
    isPlaying,
    chapterChangedAt: 0,
  });

  useEffect(() => {
    const prev = stateRef.current.chapterNumber;
    stateRef.current.chapterNumber = chapterNumber;
    stateRef.current.activeSpeaker = activeSpeaker;
    stateRef.current.isPlaying = isPlaying;
    if (prev !== chapterNumber) {
      stateRef.current.chapterChangedAt = performance.now();
    }
  }, [chapterNumber, activeSpeaker, isPlaying]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'default',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    renderer.domElement.className = 'h-full w-full block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 1.55, 6.2);
    camera.lookAt(0, 1.0, 0);

    // Balanced studio cinematic lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.85);
    keyLight.position.set(3.5, 5.5, 4.8);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(0x00f5ff, 0.9);
    rimCyan.position.set(-4.5, 3.0, -3.5);
    scene.add(rimCyan);

    const rimViolet = new THREE.DirectionalLight(0xa855f7, 0.55);
    rimViolet.position.set(4.0, 2.2, -3.2);
    scene.add(rimViolet);

    // Subtle transparent floor disc so actors feel grounded over the video frame
    const shadowDiscGeo = new THREE.CircleGeometry(0.45, 24);
    const shadowDiscMat = new THREE.MeshBasicMaterial({
      color: 0x020617,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    const actors: Record<TheaterActorId, { group: Human3DGroup; shadow: THREE.Mesh; x: number; z: number; rotY: number }> = {
      chairman: {
        group: createHuman3D({
          skinColor: 0xd9a780,
          shirtColor: 0x1e3a5f,
          pantsColor: 0x182233,
          hairColor: 0x1b1613,
          scale: 0.94,
        }),
        shadow: new THREE.Mesh(shadowDiscGeo, shadowDiscMat),
        x: -2.6,
        z: 0.4,
        rotY: 0.36,
      },
      director: {
        group: createHuman3D({
          skinColor: 0xcfa07a,
          shirtColor: 0x2563eb,
          pantsColor: 0x243447,
          hairColor: 0x251a14,
          scale: 0.91,
        }),
        shadow: new THREE.Mesh(shadowDiscGeo, shadowDiscMat),
        x: -1.9,
        z: -0.45,
        rotY: 0.24,
      },
      tech: {
        group: createHuman3D({
          skinColor: 0xe8bea0,
          shirtColor: 0x0d9488,
          pantsColor: 0x1e293b,
          hairColor: 0x2d1e17,
          scale: 0.87,
        }),
        shadow: new THREE.Mesh(shadowDiscGeo, shadowDiscMat),
        x: 1.9,
        z: -0.45,
        rotY: -0.24,
      },
      ai: {
        group: createHuman3D({
          skinColor: 0xc8f4ff,
          shirtColor: 0x0891b2,
          pantsColor: 0x0f172a,
          hairColor: 0x0e7490,
          emissiveColor: 0x00f5ff,
          emissiveIntensity: 0.55,
          scale: 0.89,
          addHaloRing: true,
        }),
        shadow: new THREE.Mesh(shadowDiscGeo, shadowDiscMat),
        x: 2.6,
        z: 0.4,
        rotY: -0.36,
      },
    };

    (Object.keys(actors) as TheaterActorId[]).forEach((id) => {
      const a = actors[id];
      a.shadow.rotation.x = -Math.PI / 2;
      a.shadow.position.y = 0.01;
      a.group.userData.setBaseY(-0.22);
      scene.add(a.shadow);
      scene.add(a.group);
    });

    stateRef.current.chapterChangedAt = performance.now();

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let rafId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const st = stateRef.current;
      elapsed += st.isPlaying ? dt : dt * 0.35;

      const staging = getChapterStaging(st.chapterNumber);
      const activeId = resolveSpeakerActorId(st.activeSpeaker);

      (Object.keys(actors) as TheaterActorId[]).forEach((id, idx) => {
        const actor = actors[id];
        const spec = staging[id];

        const wasHidden = !actor.group.visible;
        actor.group.visible = spec.visible;
        actor.shadow.visible = spec.visible;

        if (!spec.visible) return;

        // Smooth walk-in entrance when actor first enters the chapter
        if (wasHidden) {
          actor.x = spec.targetX + spec.startOffsetX;
          actor.z = spec.targetZ;
        }

        const dx = spec.targetX - actor.x;
        const dz = spec.targetZ - actor.z;
        const dist = Math.hypot(dx, dz);
        const walking = dist > 0.08;

        const lerpK = 1 - Math.exp(-3.4 * dt);
        actor.x += dx * lerpK;
        actor.z += dz * lerpK;

        const isTalking = activeId === id && st.isPlaying;
        const targetRotY = walking
          ? Math.atan2(dx, dz)
          : isTalking
            ? spec.baseRotY * 0.55
            : spec.baseRotY;

        actor.rotY += (targetRotY - actor.rotY) * (1 - Math.exp(-5.0 * dt));

        actor.group.position.x = actor.x;
        actor.group.position.z = actor.z;
        actor.group.rotation.y = actor.rotY;

        actor.shadow.position.x = actor.x;
        actor.shadow.position.z = actor.z;
        actor.shadow.position.y = -0.21;

        actor.group.userData.animate(elapsed + idx * 0.65, {
          walking,
          talking: isTalking,
          gesturing: isTalking,
          headYawTarget: isTalking ? 0 : Math.sin(elapsed * 0.8 + idx) * 0.08,
        });
      });

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      (Object.keys(actors) as TheaterActorId[]).forEach((id) => {
        disposeHuman3D(actors[id].group);
      });
      shadowDiscGeo.dispose();
      shadowDiscMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
    />
  );
};
