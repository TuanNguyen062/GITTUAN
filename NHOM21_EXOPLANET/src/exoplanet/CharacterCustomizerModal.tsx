import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCw, Save, Sparkles, UserCheck, X } from 'lucide-react';
import {
  CharacterCustomization,
  HumanAnimationName,
  HumanEmotion,
  HumanEngine,
  HumanFacePreset,
  HumanGender,
  HumanHairStyle,
} from './HumanEngine';
import { SeasonId } from './seasonsWeather';

interface CharacterCustomizerModalProps {
  initialConfig: CharacterCustomization;
  onSave: (cfg: CharacterCustomization) => void;
  onClose: () => void;
}

export const CharacterCustomizerModal: React.FC<CharacterCustomizerModalProps> = ({
  initialConfig,
  onSave,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HumanEngine | null>(null);
  const rotYRef = useRef(0.35);

  const [cfg, setCfg] = useState<CharacterCustomization>(initialConfig);
  const [emotion, setEmotion] = useState<HumanEmotion>('neutral');
  const [anim, setAnim] = useState<HumanAnimationName>('idle');
  const [savedMsg, setSavedMsg] = useState(false);

  // Mount Three.js 360-degree Character Preview
  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 380, host.clientHeight || 460);
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.6;

    const camera = new THREE.PerspectiveCamera(
      40,
      (host.clientWidth || 380) / (host.clientHeight || 460),
      0.1,
      50
    );
    camera.position.set(0, 1.38, 2.75);
    camera.lookAt(0, 1.05, 0);

    const keyLight = new THREE.DirectionalLight(0xfff5eb, 2.4);
    keyLight.position.set(2.5, 3.8, 3.2);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.4);
    rimLight.position.set(-2.5, 2.2, -2.5);
    scene.add(rimLight);

    // Pedestal
    const pedGeo = new THREE.CylinderGeometry(0.8, 0.92, 0.12, 32);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.7,
    });
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = -0.06;
    ped.receiveShadow = true;
    scene.add(ped);

    const engine = new HumanEngine(scene);
    engineRef.current = engine;

    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      rotYRef.current += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let rafId = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      engine.setRotation(rotYRef.current);
      engine.update(dt);
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      engine.dispose();
      pedGeo.dispose();
      pedMat.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Rebuild character when appearance changes
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.buildRealisticHuman(cfg);
    engine.setEmotion(emotion, 1);
    engine.play(anim);
  }, [cfg, emotion, anim]);

  const handleSave = () => {
    onSave(cfg);
    setSavedMsg(true);
    window.setTimeout(() => setSavedMsg(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div className="relative grid max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-cyan-400/45 bg-[#060d18] text-slate-100 shadow-2xl md:grid-cols-2">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 rounded-lg bg-white/10 p-1.5 text-slate-300 hover:bg-rose-500/40 hover:text-white"
          aria-label="Đóng"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left: 360-degree 3D Preview */}
        <div className="relative flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#112a3d,#050a14)] p-4">
          <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-slate-950/70 px-3 py-1 text-[11px] font-bold text-cyan-300">
            <RotateCw className="h-3.5 w-3.5" />
            <span>Kéo chuột để xoay 360°</span>
          </div>
          <div ref={mountRef} className="h-[420px] w-full cursor-grab active:cursor-grabbing" />
          <button
            type="button"
            onClick={() => {
              rotYRef.current += Math.PI / 2;
            }}
            className="mt-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs text-slate-300 hover:border-cyan-400/40"
          >
            Xoay nhanh 90°
          </button>
        </div>

        {/* Right: Vietnamese Customization Controls */}
        <div className="flex flex-col gap-3.5 overflow-y-auto p-6 text-xs">
          <div className="flex items-center gap-2 text-lg font-black text-cyan-300">
            <UserCheck className="h-5 w-5" />
            <span>TÙY CHỈNH NHÂN VẬT 3D</span>
          </div>

          {savedMsg && (
            <div className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-300">
              Đã lưu tùy chỉnh nhân vật 3D!
            </div>
          )}

          {/* Gender */}
          <div>
            <label className="font-bold text-slate-300">Chọn nhân vật</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'male', label: 'Nam Thám hiểm' },
                  { id: 'female', label: 'Nữ Khoa học gia' },
                ] as Array<{ id: HumanGender; label: string }>
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, gender: g.id }))}
                  className={`rounded-lg border px-3 py-1.5 font-bold ${
                    cfg.gender === g.id
                      ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Face Preset */}
          <div>
            <label className="font-bold text-slate-300">Khuôn mặt</label>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'explorer', label: 'Thám hiểm' },
                  { id: 'scientist', label: 'Thon gọn' },
                  { id: 'commander', label: 'Chỉ huy' },
                ] as Array<{ id: HumanFacePreset; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, facePreset: f.id }))}
                  className={`rounded-lg border px-2 py-1.5 font-semibold ${
                    cfg.facePreset === f.id
                      ? 'border-cyan-400 bg-cyan-500/25 text-white'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hair Style */}
          <div>
            <label className="font-bold text-slate-300">Kiểu tóc / Mũ</label>
            <div className="mt-1 grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'short', label: 'Tóc ngắn' },
                  { id: 'bob', label: 'Tóc bob' },
                  { id: 'ponytail', label: 'Buộc cao' },
                  { id: 'helmet', label: 'Mũ bảo hộ' },
                ] as Array<{ id: HumanHairStyle; label: string }>
              ).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, hairStyle: h.id }))}
                  className={`rounded-lg border px-2 py-1.5 font-semibold ${
                    cfg.hairStyle === h.id
                      ? 'border-cyan-400 bg-cyan-500/25 text-white'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          {/* Hair Color, Eye Color, Skin Tone */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="font-bold text-slate-300">Màu tóc</label>
              <div className="mt-1 flex gap-1.5">
                {['#2c1e16', '#18181b', '#92400e', '#cbd5e1'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setCfg((p) => ({ ...p, hairColor: col }))}
                    className={`h-6 w-6 rounded-full border-2 ${
                      cfg.hairColor === col ? 'border-cyan-300 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="font-bold text-slate-300">Màu mắt</label>
              <div className="mt-1 flex gap-1.5">
                {['#4a3520', '#0284c7', '#15803d', '#6d28d9'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setCfg((p) => ({ ...p, eyeColor: col }))}
                    className={`h-6 w-6 rounded-full border-2 ${
                      cfg.eyeColor === col ? 'border-cyan-300 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="font-bold text-slate-300">Tông da</label>
              <div className="mt-1 flex gap-1.5">
                {['#f2cbb0', '#e0ac8b', '#b87b56', '#7a4b32'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setCfg((p) => ({ ...p, skinTone: col }))}
                    className={`h-6 w-6 rounded-full border-2 ${
                      cfg.skinTone === col ? 'border-cyan-300 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Seasonal Outfit */}
          <div>
            <label className="font-bold text-slate-300">Trang phục phi hành gia theo mùa</label>
            <div className="mt-1 grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'spring', label: 'Xuân' },
                  { id: 'summer', label: 'Hè' },
                  { id: 'autumn', label: 'Thu' },
                  { id: 'winter', label: 'Đông' },
                ] as Array<{ id: SeasonId; label: string }>
              ).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setCfg((p) => ({ ...p, outfitSeason: o.id }))}
                  className={`rounded-lg border px-2 py-1.5 font-semibold ${
                    cfg.outfitSeason === o.id
                      ? 'border-cyan-400 bg-cyan-500/25 text-white'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {/* Expression Preview */}
          <div>
            <label className="flex items-center gap-1 font-bold text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              <span>Xem trước biểu cảm khuôn mặt</span>
            </label>
            <div className="mt-1 grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'neutral', label: 'Bình thường' },
                  { id: 'happy', label: 'Vui vẻ' },
                  { id: 'surprised', label: 'Ngạc nhiên' },
                  { id: 'sad', label: 'Buồn' },
                ] as Array<{ id: HumanEmotion; label: string }>
              ).map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => setEmotion(em.id)}
                  className={`rounded-lg border px-2 py-1.5 font-semibold ${
                    emotion === em.id
                      ? 'border-cyan-400 bg-cyan-500/25 text-white'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {em.label}
                </button>
              ))}
            </div>
          </div>

          {/* Animation Preview */}
          <div>
            <label className="font-bold text-slate-300">Xem trước Animation</label>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'idle', label: 'Đứng yên' },
                  { id: 'walk', label: 'Đi bộ' },
                  { id: 'run', label: 'Chạy' },
                  { id: 'crouch_idle', label: 'Cúi người' },
                  { id: 'jump', label: 'Nhảy' },
                  { id: 'swim', label: 'Bơi' },
                ] as Array<{ id: HumanAnimationName; label: string }>
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAnim(a.id)}
                  className={`rounded-lg border px-2 py-1.5 font-semibold ${
                    anim === a.id
                      ? 'border-cyan-400 bg-cyan-500/25 text-white'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
          >
            <Save className="h-4 w-4" />
            <span>Lưu tùy chỉnh</span>
          </button>
        </div>
      </div>
    </div>
  );
};
