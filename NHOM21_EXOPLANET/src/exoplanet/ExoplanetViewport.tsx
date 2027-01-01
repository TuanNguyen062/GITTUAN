import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  AlertTriangle,
  CheckCircle2,
  CloudRain,
  Compass,
  Eye,
  Flashlight,
  Hammer,
  LogOut,
  Map as MapIcon,
  Moon,
  Package,
  Pause,
  Play,
  Save,
  Settings,
  Sun,
  Thermometer,
} from 'lucide-react';
import { buildExoplanetWorld } from './worldBuilder';
import {
  CharacterCustomization,
  HumanEngine,
  updateAnimation,
} from './HumanEngine';
import { getTerrainHeight, getZoneName, WATER_LEVEL, WORLD_HALF } from './terrain';
import { exoplanetAudio } from './exoplanetAudio';
import {
  pickWeatherForContext,
  SEASONS,
  SEASON_ORDER,
  SeasonId,
  WEATHERS,
  WeatherId,
} from './seasonsWeather';
import {
  BUILDING_BLUEPRINTS,
  BuildingTypeId,
  CRAFTING_RECIPES,
  ITEM_CATALOG,
  STARTER_QUESTS,
} from './survivalSystems';
import {
  BuildSelectorBar,
  InventoryCraftingModal,
  WorldMapModal,
} from './ExoplanetPanels';
import {
  CameraPerspective,
  ExoplanetSaveData,
  ExoplanetScreen,
  ExoplanetSettings,
  ExoplanetTelemetry,
  INITIAL_HOTBAR_ITEMS,
  InventorySlot,
  PlacedBuilding,
  SurvivalVitals,
} from './types';

interface ExoplanetViewportProps {
  settings: ExoplanetSettings;
  characterConfig: CharacterCustomization;
  initialSave: ExoplanetSaveData | null;
  screen: ExoplanetScreen;
  onPause: () => void;
  onResume: () => void;
  onOpenSettings: () => void;
  onSaveGame: (snapshot: {
    pos: [number, number, number];
    yaw: number;
    pitch: number;
    perspective: CameraPerspective;
    flashlightOn: boolean;
    zoneName: string;
    playTimeSec: number;
    worldTimeSec: number;
    vitals: SurvivalVitals;
    inventory: Array<InventorySlot | null>;
    buildings: PlacedBuilding[];
    completedQuests: string[];
  }) => Promise<void>;
  onExitToMenu: () => void;
}

function createInitialInventory(): Array<InventorySlot | null> {
  const slots: Array<InventorySlot | null> = Array(40).fill(null);
  slots[0] = { itemId: 'mining_tool', count: 1 };
  slots[1] = { itemId: 'scanner', count: 1 };
  slots[2] = { itemId: 'flashlight', count: 1 };
  slots[3] = { itemId: 'oxygen_tank', count: 2 };
  slots[4] = { itemId: 'water_flask', count: 2 };
  slots[5] = { itemId: 'ration_pack', count: 3 };
  slots[6] = { itemId: 'energy_cell', count: 2 };
  slots[7] = { itemId: 'repair_kit', count: 1 };
  slots[8] = { itemId: 'iron_ore', count: 6 };
  slots[9] = { itemId: 'stone', count: 6 };
  slots[10] = { itemId: 'copper_ore', count: 4 };
  slots[11] = { itemId: 'plant_fiber', count: 5 };
  return slots;
}

export const ExoplanetViewport: React.FC<ExoplanetViewportProps> = ({
  settings,
  characterConfig,
  initialSave,
  screen,
  onPause,
  onResume,
  onOpenSettings,
  onSaveGame,
  onExitToMenu,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const onPauseRef = useRef(onPause);
  onPauseRef.current = onPause;

  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [buildMode, setBuildMode] = useState(false);
  const [selectedBuildType, setSelectedBuildType] = useState<BuildingTypeId>('foundation');

  const [inventory, setInventory] = useState<Array<InventorySlot | null>>(
    () => initialSave?.inventory ?? createInitialInventory()
  );
  const [buildings, setBuildings] = useState<PlacedBuilding[]>(
    () => initialSave?.buildings ?? []
  );
  const [completedQuests, setCompletedQuests] = useState<string[]>(
    () => initialSave?.completedQuests ?? []
  );
  const [vitals, setVitals] = useState<SurvivalVitals>(
    () =>
      initialSave?.vitals ?? {
        health: 100,
        hunger: 88,
        thirst: 86,
        oxygen: 96,
        stamina: 100,
        suitEnergy: 92,
      }
  );

  const inventoryRef = useRef(inventory);
  inventoryRef.current = inventory;
  const buildingsRef = useRef(buildings);
  buildingsRef.current = buildings;
  const vitalsRef = useRef(vitals);
  vitalsRef.current = vitals;
  const buildModeRef = useRef(buildMode);
  buildModeRef.current = buildMode;
  const selectedBuildTypeRef = useRef(selectedBuildType);
  selectedBuildTypeRef.current = selectedBuildType;
  const modalOpenRef = useRef(false);
  modalOpenRef.current = inventoryOpen || mapOpen;

  const showToast = useCallback((msg: string) => {
    setActionToast(msg);
    window.setTimeout(() => setActionToast((cur) => (cur === msg ? null : cur)), 2200);
  }, []);

  const markQuestDone = useCallback((qid: string) => {
    setCompletedQuests((prev) => (prev.includes(qid) ? prev : [...prev, qid]));
  }, []);

  const addItemToInventory = useCallback((itemId: string, count: number) => {
    setInventory((prev) => {
      const next = [...prev];
      const def = ITEM_CATALOG[itemId];
      const maxStack = def?.maxStack ?? 50;
      let remaining = count;
      for (let i = 0; i < next.length && remaining > 0; i++) {
        const s = next[i];
        if (s && s.itemId === itemId && s.count < maxStack) {
          const add = Math.min(remaining, maxStack - s.count);
          next[i] = { itemId, count: s.count + add };
          remaining -= add;
        }
      }
      for (let i = 0; i < next.length && remaining > 0; i++) {
        if (!next[i]) {
          const add = Math.min(remaining, maxStack);
          next[i] = { itemId, count: add };
          remaining -= add;
        }
      }
      return next;
    });
  }, []);

  const [telemetry, setTelemetry] = useState<ExoplanetTelemetry>(() => ({
    x: initialSave?.playerPos[0] ?? 8,
    y: initialSave?.playerPos[1] ?? getTerrainHeight(8, 12),
    z: initialSave?.playerPos[2] ?? 12,
    yawDeg: 0,
    zoneName: initialSave?.zoneName ?? 'Vùng Tàu Vũ Trụ Gặp Sự Cố',
    perspective: initialSave?.perspective ?? 'fps',
    flashlightOn: initialSave?.flashlightOn ?? true,
    crouching: false,
    sprinting: false,
    grounded: true,
    pointerLocked: false,
    fps: 60,
    selectedSlot: 1,
    timeOfDayHour: 15.5,
    isNight: false,
    temperatureC: 24,
    season: 'spring',
    dayNumber: 1,
    weather: 'sunny',
    interactPrompt: null,
  }));

  const stateRef = useRef({
    pos: new THREE.Vector3(
      initialSave?.playerPos[0] ?? 8,
      initialSave?.playerPos[1] ?? getTerrainHeight(8, 12),
      initialSave?.playerPos[2] ?? 12
    ),
    velY: 0,
    yaw: initialSave?.yaw ?? 0.55,
    pitch: initialSave?.pitch ?? -0.05,
    perspective: (initialSave?.perspective ?? 'fps') as CameraPerspective,
    flashlightOn: initialSave?.flashlightOn ?? true,
    crouching: false,
    sprinting: false,
    grounded: true,
    playTimeSec: initialSave?.playTimeSec ?? 0,
    worldTimeSec: initialSave?.worldTimeSec ?? (15.5 / 24) * (settings.minutesPerDay * 60),
    selectedSlot: 1,
    buildRotY: 0,
    weatherSeed: 1,
    weatherTimer: 0,
    currentWeather: 'sunny' as WeatherId,
    startDistMoved: 0,
  });

  const worldHandleRef = useRef<ReturnType<typeof buildExoplanetWorld> | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const handleUseInventorySlot = useCallback(
    (slotIdx: number) => {
      const slot = inventoryRef.current[slotIdx];
      if (!slot) return;
      const def = ITEM_CATALOG[slot.itemId];
      if (!def?.restore) return;
      setVitals((v) => ({
        health: Math.min(100, v.health + (def.restore?.health ?? 0)),
        hunger: Math.min(100, v.hunger + (def.restore?.hunger ?? 0)),
        thirst: Math.min(100, v.thirst + (def.restore?.thirst ?? 0)),
        oxygen: Math.min(100, v.oxygen + (def.restore?.oxygen ?? 0)),
        stamina: v.stamina,
        suitEnergy: Math.min(100, v.suitEnergy + (def.restore?.suitEnergy ?? 0)),
      }));
      if (slot.itemId === 'water_flask' || slot.itemId === 'water_raw') markQuestDone('q3_water');
      if (slot.itemId === 'energy_cell') markQuestDone('q7_power');
      setInventory((prev) => {
        const next = [...prev];
        const cur = next[slotIdx];
        if (!cur) return next;
        next[slotIdx] = cur.count > 1 ? { ...cur, count: cur.count - 1 } : null;
        return next;
      });
      showToast(`Đã sử dụng ${def.name}`);
    },
    [markQuestDone, showToast]
  );

  const handleDropInventorySlot = useCallback((slotIdx: number) => {
    setInventory((prev) => {
      const next = [...prev];
      next[slotIdx] = null;
      return next;
    });
  }, []);

  const handleDeleteOneInventorySlot = useCallback((slotIdx: number) => {
    setInventory((prev) => {
      const next = [...prev];
      const cur = next[slotIdx];
      if (!cur) return next;
      next[slotIdx] = cur.count > 1 ? { ...cur, count: cur.count - 1 } : null;
      return next;
    });
  }, []);

  const handleCraftRecipe = useCallback(
    (recipeId: string) => {
      const rec = CRAFTING_RECIPES.find((r) => r.id === recipeId);
      if (!rec) return;
      setInventory((prev) => {
        const next = prev.map((s) => (s ? { ...s } : null));
        for (const ing of rec.ingredients) {
          const total = next.reduce(
            (sum, s) => (s && s.itemId === ing.itemId ? sum + s.count : sum),
            0
          );
          if (total < ing.count) return prev;
        }
        for (const ing of rec.ingredients) {
          let rem = ing.count;
          for (let i = 0; i < next.length && rem > 0; i++) {
            const s = next[i];
            if (s && s.itemId === ing.itemId) {
              const take = Math.min(rem, s.count);
              s.count -= take;
              rem -= take;
              if (s.count <= 0) next[i] = null;
            }
          }
        }
        const outDef = ITEM_CATALOG[rec.outputId];
        const maxStack = outDef?.maxStack ?? 50;
        let remOut = rec.outputCount;
        for (let i = 0; i < next.length && remOut > 0; i++) {
          const s = next[i];
          if (s && s.itemId === rec.outputId && s.count < maxStack) {
            const add = Math.min(remOut, maxStack - s.count);
            s.count += add;
            remOut -= add;
          }
        }
        for (let i = 0; i < next.length && remOut > 0; i++) {
          if (!next[i]) {
            const add = Math.min(remOut, maxStack);
            next[i] = { itemId: rec.outputId, count: add };
            remOut -= add;
          }
        }
        return next;
      });
      markQuestDone('q5_craft');
      showToast(`Đã chế tạo ${ITEM_CATALOG[rec.outputId]?.name ?? 'vật phẩm'}!`);
    },
    [markQuestDone, showToast]
  );

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: settingsRef.current.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(
      settingsRef.current.graphicsQuality === 'low'
        ? 1
        : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.setSize(host.clientWidth || 1280, host.clientHeight || 720);
    renderer.shadowMap.enabled = settingsRef.current.graphicsQuality !== 'low';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.45;

    const camera = new THREE.PerspectiveCamera(
      settingsRef.current.fov,
      (host.clientWidth || 1280) / (host.clientHeight || 720),
      0.1,
      620
    );
    cameraRef.current = camera;

    const flashlight = new THREE.SpotLight(0xd8f8ff, 18, 55, Math.PI / 5.5, 0.45, 1.4);
    const flashTarget = new THREE.Object3D();
    flashTarget.position.set(0, 0, -10);
    camera.add(flashlight);
    camera.add(flashTarget);
    flashlight.target = flashTarget;
    flashlight.visible = stateRef.current.flashlightOn;
    scene.add(camera);

    const world = buildExoplanetWorld(scene);
    world.setQuality(settingsRef.current.graphicsQuality);
    world.syncBuildings(buildingsRef.current);
    worldHandleRef.current = world;

    const humanEngine = new HumanEngine(scene);
    const humanModel = humanEngine.buildRealisticHuman(characterConfig);
    humanModel.visible = stateRef.current.perspective === 'tps';

    // Cold breath vapor particles in winter
    const breathGeo = new THREE.BufferGeometry();
    const breathPos = new Float32Array(18 * 3);
    breathGeo.setAttribute('position', new THREE.BufferAttribute(breathPos, 3));
    const breathMat = new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.14,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const breathPoints = new THREE.Points(breathGeo, breathMat);
    breathPoints.visible = false;
    scene.add(breathPoints);

    const composer = new EffectComposer(renderer);
    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(host.clientWidth || 1280, host.clientHeight || 720),
      0.42,
      0.55,
      0.82
    );
    const outputPass = new OutputPass();
    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    const keys: Record<string, boolean> = {};
    let pointerLocked = false;
    let eyeHeight = 1.72;
    let stepTimer = 0;
    let draggingLook = false;

    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === renderer.domElement;
      pointerLocked = locked;
      if (!locked && screenRef.current === 'playing' && !modalOpenRef.current) {
        onPauseRef.current();
      }
    };

    const getBuildTargetPos = () => {
      const st = stateRef.current;
      const dist = 5.5;
      const bx = Math.round((st.pos.x - Math.sin(st.yaw) * dist) * 2) / 2;
      const bz = Math.round((st.pos.z - Math.cos(st.yaw) * dist) * 2) / 2;
      const by = getTerrainHeight(bx, bz);
      const bp = BUILDING_BLUEPRINTS.find((b) => b.id === selectedBuildTypeRef.current);
      const canAfford =
        bp?.cost.every(
          (c) =>
            inventoryRef.current.reduce(
              (sum, s) => (s && s.itemId === c.itemId ? sum + s.count : sum),
              0
            ) >= c.count
        ) ?? false;
      return { bx, by, bz, valid: canAfford && by > WATER_LEVEL - 0.5 };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (screenRef.current !== 'playing' || modalOpenRef.current) return;
      if (buildModeRef.current && e.button === 0) {
        const { bx, by, bz, valid } = getBuildTargetPos();
        const bp = BUILDING_BLUEPRINTS.find((b) => b.id === selectedBuildTypeRef.current);
        if (valid && bp) {
          setInventory((prev) => {
            const next = prev.map((s) => (s ? { ...s } : null));
            for (const c of bp.cost) {
              let rem = c.count;
              for (let i = 0; i < next.length && rem > 0; i++) {
                const s = next[i];
                if (s && s.itemId === c.itemId) {
                  const take = Math.min(rem, s.count);
                  s.count -= take;
                  rem -= take;
                  if (s.count <= 0) next[i] = null;
                }
              }
            }
            return next;
          });
          setBuildings((prev) => [
            ...prev,
            {
              id: `b_${Date.now()}`,
              type: bp.id,
              x: bx,
              y: by,
              z: bz,
              rotY: stateRef.current.buildRotY,
            },
          ]);
          markQuestDone('q6_shelter');
          if (bp.id === 'solar_panel') markQuestDone('q7_power');
          showToast(`Đã xây dựng ${bp.name}!`);
        } else {
          showToast('Không đủ nguyên liệu hoặc vị trí không hợp lệ!');
        }
        return;
      }
      if (!pointerLocked && e.button === 0) {
        draggingLook = true;
      }
    };
    const onPointerUp = () => {
      draggingLook = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (
        (!pointerLocked && !draggingLook) ||
        screenRef.current !== 'playing' ||
        modalOpenRef.current
      )
        return;
      const sens = 0.0021 * settingsRef.current.mouseSensitivity;
      const yMult = settingsRef.current.invertY ? -1 : 1;
      stateRef.current.yaw -= e.movementX * sens;
      stateRef.current.pitch = THREE.MathUtils.clamp(
        stateRef.current.pitch - e.movementY * sens * yMult,
        -1.42,
        1.42
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === 'Tab') {
        e.preventDefault();
        if (screenRef.current === 'playing') {
          if (document.pointerLockElement) document.exitPointerLock();
          setMapOpen(false);
          setInventoryOpen((v) => !v);
        }
        return;
      }
      if (e.code === 'Escape') {
        if (inventoryOpen || mapOpen) {
          setInventoryOpen(false);
          setMapOpen(false);
          return;
        }
        if (document.pointerLockElement) {
          document.exitPointerLock();
        } else if (screenRef.current === 'playing') {
          onPauseRef.current();
        }
        return;
      }
      if (screenRef.current !== 'playing' || modalOpenRef.current) return;

      if (e.code === 'KeyF') {
        stateRef.current.flashlightOn = !stateRef.current.flashlightOn;
        flashlight.visible = stateRef.current.flashlightOn;
        exoplanetAudio.playFlashlightClick();
        markQuestDone('q2_suit');
      } else if (e.code === 'KeyV') {
        stateRef.current.perspective =
          stateRef.current.perspective === 'fps' ? 'tps' : 'fps';
        humanModel.visible = stateRef.current.perspective === 'tps';
      } else if (e.code === 'KeyB') {
        setBuildMode((v) => !v);
      } else if (e.code === 'KeyM') {
        if (document.pointerLockElement) document.exitPointerLock();
        setMapOpen((v) => !v);
      } else if (e.code === 'KeyR' && buildModeRef.current) {
        stateRef.current.buildRotY += Math.PI / 4;
      } else if (e.code === 'KeyE') {
        const target = world.findNearestResource(stateRef.current.pos.x, stateRef.current.pos.z);
        if (target) {
          addItemToInventory(target.itemId, target.count);
          if (target.itemId === 'water_raw') markQuestDone('q3_water');
          else markQuestDone('q4_minerals');
          showToast(`+ ${target.count} ${target.label}`);
        }
      } else if (e.code === 'Space' && stateRef.current.grounded) {
        stateRef.current.velY = 8.4;
        stateRef.current.grounded = false;
        exoplanetAudio.playJump();
      } else if (e.code >= 'Digit1' && e.code <= 'Digit8') {
        stateRef.current.selectedSlot = Number(e.code.replace('Digit', ''));
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || 1280;
      const h = host.clientHeight || 720;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
    };

    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameCounter = 0;
    let fpsAccumulator = 0;
    let measuredFps = 60;
    let uiSyncTimer = 0;
    const playerRadius = 0.55;
    const camPosTmp = new THREE.Vector3();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      frameCounter++;
      fpsAccumulator += dt;
      if (fpsAccumulator >= 0.5) {
        measuredFps = Math.round(frameCounter / fpsAccumulator);
        frameCounter = 0;
        fpsAccumulator = 0;
      }

      if (screenRef.current === 'playing' && !modalOpenRef.current) {
        elapsed += dt;
        const st = stateRef.current;
        st.playTimeSec += dt;
        st.worldTimeSec += dt * settingsRef.current.timeScale;

        // Sync placed buildings
        world.syncBuildings(buildingsRef.current);

        // Compute Season & Day from worldTimeSec (default 40 min/day, 15 days/season)
        const secPerDay = Math.max(60, settingsRef.current.minutesPerDay * 60);
        const totalDays = Math.floor(st.worldTimeSec / secPerDay);
        const timeOfDayHour = ((st.worldTimeSec % secPerDay) / secPerDay) * 24;
        const daysPerSeason = Math.max(1, settingsRef.current.daysPerSeason);
        const autoSeasonIdx = Math.floor(totalDays / daysPerSeason) % 4;
        const activeSeason: SeasonId =
          settingsRef.current.seasonOverride === 'auto'
            ? SEASON_ORDER[autoSeasonIdx]
            : settingsRef.current.seasonOverride;
        const dayNumber = (totalDays % daysPerSeason) + 1;

        const zoneName = getZoneName(st.pos.x, st.pos.z, st.pos.y);

        // Update weather every ~45 seconds or when overridden
        st.weatherTimer -= dt;
        if (settingsRef.current.weatherOverride !== 'auto') {
          st.currentWeather = settingsRef.current.weatherOverride;
        } else if (st.weatherTimer <= 0) {
          st.weatherTimer = 45;
          st.weatherSeed += 1;
          const isN = timeOfDayHour < 6 || timeOfDayHour >= 18.5;
          st.currentWeather = pickWeatherForContext(activeSeason, zoneName, isN, st.weatherSeed);
        }

        st.crouching = Boolean(keys['ControlLeft'] || keys['ControlRight'] || keys['KeyC']);
        st.sprinting = Boolean(
          (keys['ShiftLeft'] || keys['ShiftRight']) && !st.crouching && vitalsRef.current.stamina > 4
        );

        const moveFwd =
          (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const moveSide =
          (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);

        const moveSpeed = st.crouching ? 3.1 : st.sprinting ? 10.2 : 5.6;
        let horizSpeed = 0;

        if (moveFwd !== 0 || moveSide !== 0) {
          const len = Math.hypot(moveFwd, moveSide);
          const nf = moveFwd / len;
          const ns = moveSide / len;

          const sinY = Math.sin(st.yaw);
          const cosY = Math.cos(st.yaw);
          const dx = (-sinY * nf + cosY * ns) * moveSpeed * dt;
          const dz = (-cosY * nf - sinY * ns) * moveSpeed * dt;

          const nextX = THREE.MathUtils.clamp(st.pos.x + dx, -WORLD_HALF + 12, WORLD_HALF - 12);
          const nextZ = THREE.MathUtils.clamp(st.pos.z + dz, -WORLD_HALF + 12, WORLD_HALF - 12);

          const nextGround = getTerrainHeight(nextX, nextZ);
          if (nextGround - st.pos.y < 1.35 || !st.grounded) {
            st.pos.x = nextX;
            st.pos.z = nextZ;
            horizSpeed = moveSpeed;
            st.startDistMoved += moveSpeed * dt;
            if (st.startDistMoved > 6) markQuestDone('q1_wake');
          }
        }

        // Cave signal quest check
        if (Math.hypot(st.pos.x + 105, st.pos.z - 90) < 28) {
          markQuestDone('q8_signal');
        }

        // Collision resolution
        for (let i = 0; i < world.colliders.length; i++) {
          const col = world.colliders[i];
          if (st.pos.y > col.maxY || st.pos.y + 1.8 < col.minY) continue;
          const dx = st.pos.x - col.x;
          const dz = st.pos.z - col.z;
          const dist = Math.hypot(dx, dz);
          const minDist = col.radius + playerRadius;
          if (dist < minDist) {
            if (dist > 0.0001) {
              const push = minDist - dist;
              st.pos.x += (dx / dist) * push;
              st.pos.z += (dz / dist) * push;
            } else {
              st.pos.x += minDist;
            }
          }
        }

        // Gravity & Terrain
        st.velY -= 22 * dt;
        st.pos.y += st.velY * dt;
        const groundY = getTerrainHeight(st.pos.x, st.pos.z);
        if (st.pos.y <= groundY) {
          st.pos.y = groundY;
          st.velY = 0;
          st.grounded = true;
        } else if (st.pos.y > groundY + 0.15) {
          st.grounded = false;
        }

        // Footsteps SFX
        if (st.grounded && horizSpeed > 0.5) {
          stepTimer -= dt;
          if (stepTimer <= 0) {
            const inWater = st.pos.y < WATER_LEVEL + 0.25 && activeSeason !== 'winter';
            exoplanetAudio.playFootstep(st.sprinting, inWater);
            stepTimer = st.sprinting ? 0.32 : st.crouching ? 0.58 : 0.45;
          }
        } else {
          stepTimer = 0.08;
        }

        // Build preview
        if (buildModeRef.current) {
          const { bx, by, bz, valid } = getBuildTargetPos();
          world.updateBuildPreview(true, selectedBuildTypeRef.current, bx, by, bz, st.buildRotY, valid);
        } else {
          world.updateBuildPreview(false, null, 0, 0, 0, 0, false);
        }

        const targetEye = st.crouching ? 1.05 : 1.72;
        eyeHeight = THREE.MathUtils.damp(eyeHeight, targetEye, 12, dt);
        const bob =
          st.grounded && horizSpeed > 0.5
            ? Math.sin(elapsed * (st.sprinting ? 13 : 8.5)) * 0.045
            : 0;

        humanEngine.setPosition(st.pos.x, st.pos.y, st.pos.z);
        humanEngine.setRotation(st.yaw + Math.PI);
        const isSwimming = st.pos.y < WATER_LEVEL + 0.15 && activeSeason !== 'winter';
        updateAnimation(humanEngine, {
          isSwimming,
          isJumping: !st.grounded,
          isCrouching: st.crouching,
          isMoving: horizSpeed > 0.3,
          isRunning: st.sprinting && horizSpeed > 0.3,
        });
        humanEngine.update(dt);

        // Cold breath vapor in winter when temperature <= 2°C
        breathPoints.visible = activeSeason === 'winter' && st.perspective === 'tps';
        if (breathPoints.visible) {
          const bAttr = breathGeo.attributes.position as THREE.BufferAttribute;
          const phase = (elapsed * 0.8) % 1;
          for (let i = 0; i < 18; i++) {
            const t = (phase + i / 18) % 1;
            bAttr.setXYZ(
              i,
              st.pos.x - Math.sin(st.yaw) * (0.25 + t * 0.9),
              st.pos.y + 1.58 + t * 0.35,
              st.pos.z - Math.cos(st.yaw) * (0.25 + t * 0.9)
            );
          }
          bAttr.needsUpdate = true;
          breathMat.opacity = 0.4 * (1 - phase);
        }

        if (st.perspective === 'fps') {
          camera.position.set(st.pos.x, st.pos.y + eyeHeight + bob, st.pos.z);
        } else {
          const distBack = 3.8;
          const camX = st.pos.x + Math.sin(st.yaw) * Math.cos(st.pitch) * distBack;
          const camZ = st.pos.z + Math.cos(st.yaw) * Math.cos(st.pitch) * distBack;
          const rawCamY = st.pos.y + eyeHeight + 0.45 - Math.sin(st.pitch) * distBack * 0.7;
          const minCamY = getTerrainHeight(camX, camZ) + 0.45;
          camPosTmp.set(camX, Math.max(rawCamY, minCamY), camZ);
          camera.position.lerp(camPosTmp, Math.min(1, dt * 16));
        }

        camera.rotation.order = 'YXZ';
        camera.rotation.y = st.yaw;
        camera.rotation.x = st.pitch;

        const envState = world.update(
          elapsed,
          dt,
          activeSeason,
          st.currentWeather,
          timeOfDayHour,
          st.pos
        );

        uiSyncTimer += dt;
        if (uiSyncTimer >= 0.2) {
          const stepDt = uiSyncTimer;
          uiSyncTimer = 0;

          // Update survival vitals smoothly
          const wMeta = WEATHERS[st.currentWeather];
          setVitals((v) => {
            const stamina = st.sprinting
              ? Math.max(0, v.stamina - 14 * stepDt)
              : Math.min(100, v.stamina + 10 * stepDt);
            const hunger = Math.max(0, v.hunger - 0.14 * stepDt);
            const thirst = Math.max(0, v.thirst - (st.sprinting ? 0.28 : 0.18) * stepDt);
            const oxygen = Math.max(0, v.oxygen - 0.1 * stepDt);
            const suitDrain =
              (st.flashlightOn ? 0.12 : 0) + wMeta.suitDrainPerSec;
            const suitEnergy = Math.max(0, v.suitEnergy - suitDrain * stepDt);
            const healthPenalty =
              (hunger < 5 || thirst < 5 || oxygen < 5 ? 1.5 : 0) +
              (st.currentWeather === 'acid_rain' && suitEnergy < 5 ? 1.2 : 0);
            const health = Math.max(1, v.health - healthPenalty * stepDt);
            return { health, hunger, thirst, oxygen, stamina, suitEnergy };
          });

          const nearRes = world.findNearestResource(st.pos.x, st.pos.z);
          const deg = (((-st.yaw * 180) / Math.PI) % 360 + 360) % 360;
          setTelemetry({
            x: Math.round(st.pos.x),
            y: Math.round(st.pos.y * 10) / 10,
            z: Math.round(st.pos.z),
            yawDeg: Math.round(deg),
            zoneName,
            perspective: st.perspective,
            flashlightOn: st.flashlightOn,
            crouching: st.crouching,
            sprinting: st.sprinting,
            grounded: st.grounded,
            pointerLocked,
            fps: measuredFps,
            selectedSlot: st.selectedSlot,
            timeOfDayHour,
            isNight: envState.isNight,
            temperatureC: envState.temperatureC,
            season: activeSeason,
            dayNumber,
            weather: st.currentWeather,
            interactPrompt: nearRes ? `[E] Thu thập ${nearRes.label}` : null,
          });
        }
      }

      const useBloom =
        settingsRef.current.graphicsQuality === 'high' ||
        settingsRef.current.graphicsQuality === 'ultra';
      if (useBloom) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      world.dispose();
      humanEngine.dispose();
      breathGeo.dispose();
      breathMat.dispose();
      envTex.dispose();
      pmremGenerator.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [addItemToInventory, markQuestDone, showToast]);

  useEffect(() => {
    const cam = cameraRef.current;
    const rend = rendererRef.current;
    const world = worldHandleRef.current;
    if (cam) {
      cam.fov = settings.fov;
      cam.updateProjectionMatrix();
    }
    if (rend) {
      rend.setPixelRatio(
        settings.graphicsQuality === 'low' ? 1 : Math.min(window.devicePixelRatio || 1, 2)
      );
      rend.shadowMap.enabled = settings.graphicsQuality !== 'low';
    }
    if (world) {
      world.setQuality(settings.graphicsQuality);
    }
  }, [settings]);

  const safeRequestPointerLock = () => {
    const el = rendererRef.current?.domElement;
    if (!el || document.pointerLockElement === el || modalOpenRef.current) return;
    try {
      const res = el.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (res && typeof res.catch === 'function') {
        res.catch(() => {});
      }
    } catch {
      // Fallback drag-to-look remains active
    }
  };

  const requestLock = () => {
    if (screen !== 'playing' || modalOpenRef.current) return;
    exoplanetAudio.startAmbient();
    safeRequestPointerLock();
  };

  const handleResumeClick = () => {
    onResume();
    exoplanetAudio.startAmbient();
    safeRequestPointerLock();
  };

  const handleManualSave = async () => {
    const st = stateRef.current;
    await onSaveGame({
      pos: [st.pos.x, st.pos.y, st.pos.z],
      yaw: st.yaw,
      pitch: st.pitch,
      perspective: st.perspective,
      flashlightOn: st.flashlightOn,
      zoneName: getZoneName(st.pos.x, st.pos.z, st.pos.y),
      playTimeSec: st.playTimeSec,
      worldTimeSec: st.worldTimeSec,
      vitals: vitalsRef.current,
      inventory: inventoryRef.current,
      buildings: buildingsRef.current,
      completedQuests,
    });
    setSaveNotice('Đã lưu toàn bộ thế giới & chỉ số vào IndexedDB!');
    window.setTimeout(() => setSaveNotice(null), 2500);
  };

  const activeQuest =
    STARTER_QUESTS.find((q) => !completedQuests.includes(q.id)) ??
    STARTER_QUESTS[STARTER_QUESTS.length - 1];

  const weatherMeta = WEATHERS[telemetry.weather];
  const lowVitalWarning =
    vitals.oxygen < 25
      ? 'Cảnh báo: Oxy xuống thấp!'
      : vitals.thirst < 25
      ? 'Cảnh báo: Đang khát nước!'
      : vitals.hunger < 25
      ? 'Cảnh báo: Đói năng lượng!'
      : vitals.suitEnergy < 20
      ? 'Cảnh báo: Pin bộ đồ yếu!'
      : weatherMeta.warningText ?? null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040914] select-none">
      <div
        ref={mountRef}
        onClick={requestLock}
        className="h-full w-full cursor-crosshair"
      />

      {screen === 'playing' && (
        <>
          {/* Top Left: Vitals, Season, Weather, Clock, Location */}
          <div className="pointer-events-none absolute top-3 left-3 w-72 rounded-2xl border border-cyan-400/35 bg-slate-950/70 p-3 text-xs text-slate-100 shadow-lg backdrop-blur-md">
            <div className="flex items-center justify-between font-bold text-cyan-300">
              <span className="flex items-center gap-1.5 truncate">
                <Compass className="h-3.5 w-3.5 shrink-0" />
                {telemetry.zoneName}
              </span>
              <span className="font-mono text-[10px] text-emerald-300">{telemetry.fps} FPS</span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-200">
              <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 font-bold text-cyan-200">
                {SEASONS[telemetry.season].label} · Ngày {telemetry.dayNumber}
              </span>
              <span className="inline-flex items-center gap-1">
                {telemetry.isNight ? (
                  <Moon className="h-3 w-3 text-violet-300" />
                ) : (
                  <Sun className="h-3 w-3 text-amber-300" />
                )}
                {String(Math.floor(telemetry.timeOfDayHour)).padStart(2, '0')}:
                {String(Math.floor((telemetry.timeOfDayHour % 1) * 60)).padStart(2, '0')}
              </span>
              <span className="inline-flex items-center gap-1 text-sky-200">
                <Thermometer className="h-3 w-3 text-cyan-300" />
                {telemetry.temperatureC}°C
              </span>
            </div>

            <div className="mt-1 flex items-center gap-1.5 text-[10px] text-sky-200">
              <CloudRain className="h-3 w-3 text-cyan-300" />
              <span>Thời tiết: <b>{weatherMeta.label}</b></span>
            </div>

            {/* Survival Vitals Bars */}
            <div className="mt-2 grid grid-cols-2 gap-x-2.5 gap-y-1 text-[10px]">
              {[
                { label: 'Máu', val: vitals.health, color: 'bg-rose-500' },
                { label: 'Oxy', val: vitals.oxygen, color: 'bg-cyan-400' },
                { label: 'Đói', val: vitals.hunger, color: 'bg-amber-400' },
                { label: 'Khát', val: vitals.thirst, color: 'bg-sky-400' },
                { label: 'Thể lực', val: vitals.stamina, color: 'bg-emerald-400' },
                { label: 'Bộ đồ', val: vitals.suitEnergy, color: 'bg-violet-400' },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between text-[9px] text-slate-300">
                    <span>{bar.label}</span>
                    <span>{Math.round(bar.val)}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full ${bar.color} transition-all`}
                      style={{ width: `${Math.round(bar.val)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-2 flex items-center gap-1.5 text-[10px]">
              <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-cyan-200">
                <Eye className="h-3 w-3" />
                {telemetry.perspective === 'fps' ? 'FPS' : 'TPS'}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${
                  telemetry.flashlightOn ? 'bg-cyan-500/20 text-cyan-300' : 'bg-white/5 text-slate-400'
                }`}
              >
                <Flashlight className="h-3 w-3" />
                {telemetry.flashlightOn ? 'Đèn Bật' : 'Đèn Tắt'}
              </span>
              <span className="font-mono text-[9px] text-slate-400">
                {telemetry.x},{telemetry.z}
              </span>
            </div>
          </div>

          {/* Top Center: Compass + Low Vital / Weather Alert */}
          <div className="pointer-events-none absolute top-3 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1.5">
            <div className="rounded-full border border-cyan-400/35 bg-slate-950/70 px-5 py-1.5 text-xs backdrop-blur-md">
              <div className="flex items-center gap-4 font-mono text-[11px] font-bold text-slate-300">
                <span className={telemetry.yawDeg > 315 || telemetry.yawDeg < 45 ? 'text-cyan-300' : ''}>Bắc</span>
                <span className={telemetry.yawDeg >= 45 && telemetry.yawDeg < 135 ? 'text-cyan-300' : ''}>Đông</span>
                <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-cyan-200">{telemetry.yawDeg}°</span>
                <span className={telemetry.yawDeg >= 135 && telemetry.yawDeg < 225 ? 'text-cyan-300' : ''}>Nam</span>
                <span className={telemetry.yawDeg >= 225 && telemetry.yawDeg <= 315 ? 'text-cyan-300' : ''}>Tây</span>
              </div>
            </div>
            {lowVitalWarning && (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-950/80 px-3.5 py-1 text-[11px] font-bold text-amber-200 backdrop-blur-md">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                <span>{lowVitalWarning}</span>
              </div>
            )}
          </div>

          {/* Top Right: Radar Minimap + Quick Action Buttons + Current Quest */}
          <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
            <div className="pointer-events-none relative h-24 w-24 overflow-hidden rounded-full border-2 border-cyan-400/45 bg-slate-950/75 shadow-lg backdrop-blur-md">
              <div className="absolute inset-2.5 rounded-full border border-cyan-400/20" />
              {[
                { x: -14, z: -18, color: 'bg-amber-400' },
                { x: 75, z: 65, color: 'bg-sky-400' },
                { x: -105, z: 90, color: 'bg-violet-400' },
              ].map((lm, i) => {
                const dx = THREE.MathUtils.clamp((lm.x - telemetry.x) * 0.3, -38, 38);
                const dz = THREE.MathUtils.clamp((lm.z - telemetry.z) * 0.3, -38, 38);
                return (
                  <span
                    key={i}
                    className={`absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full ${lm.color}`}
                    style={{ left: `${48 + dx}px`, top: `${48 + dz}px` }}
                  />
                );
              })}
              <span className="absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300" />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (document.pointerLockElement) document.exitPointerLock();
                  setInventoryOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
              >
                <Package className="h-3.5 w-3.5" />
                <span>Túi (Tab)</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setBuildMode((v) => !v);
                }}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                  buildMode
                    ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                    : 'border-cyan-400/35 bg-slate-950/75 text-cyan-200 hover:bg-cyan-500/20'
                }`}
              >
                <Hammer className="h-3.5 w-3.5" />
                <span>Xây (B)</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (document.pointerLockElement) document.exitPointerLock();
                  setMapOpen(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
              >
                <MapIcon className="h-3.5 w-3.5" />
                <span>Bản đồ (M)</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (document.pointerLockElement) document.exitPointerLock();
                  onPause();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-500/20"
              >
                <Pause className="h-3.5 w-3.5" />
                <span>ESC</span>
              </button>
            </div>

            {/* Right Quest Tracker */}
            <div className="pointer-events-none w-64 rounded-xl border border-cyan-400/30 bg-slate-950/70 p-2.5 text-left backdrop-blur-md">
              <div className="flex items-center justify-between text-[10px] font-bold text-cyan-300 uppercase">
                <span>Nhiệm vụ ({completedQuests.length}/{STARTER_QUESTS.length})</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              </div>
              <div className="mt-1 text-xs font-bold text-white">{activeQuest.title}</div>
              <div className="mt-0.5 text-[10px] text-slate-300">{activeQuest.description}</div>
            </div>
          </div>

          {/* Center Crosshair & Interact Prompt */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3">
            <div className="h-2.5 w-2.5 rounded-full border border-cyan-300/90 bg-cyan-300/40 shadow-[0_0_10px_rgba(34,211,238,0.85)]" />
            {telemetry.interactPrompt && (
              <div className="rounded-full border border-cyan-400/60 bg-slate-950/85 px-4 py-1 text-xs font-bold text-cyan-200 backdrop-blur-md">
                {telemetry.interactPrompt}
              </div>
            )}
            {actionToast && (
              <div className="rounded-full border border-emerald-400/60 bg-emerald-950/85 px-4 py-1 text-xs font-bold text-emerald-200 backdrop-blur-md">
                {actionToast}
              </div>
            )}
          </div>

          {/* Build Mode Selector */}
          {buildMode && (
            <BuildSelectorBar
              selectedType={selectedBuildType}
              inventory={inventory}
              onSelectType={setSelectedBuildType}
              onClose={() => setBuildMode(false)}
            />
          )}

          {/* Bottom Center: 8-Slot Hotbar */}
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center gap-1 px-4">
            <div className="rounded-full border border-cyan-400/25 bg-slate-950/70 px-3 py-0.5 text-[11px] font-semibold text-cyan-200 backdrop-blur-md">
              {INITIAL_HOTBAR_ITEMS.find((i) => i.slot === telemetry.selectedSlot)?.name}
            </div>
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-cyan-400/35 bg-slate-950/75 p-1.5 shadow-xl backdrop-blur-md">
              {INITIAL_HOTBAR_ITEMS.map((item) => {
                const active = telemetry.selectedSlot === item.slot;
                const invMatch = inventory.find((s) => s?.itemId === item.id);
                const count = invMatch?.count ?? 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      stateRef.current.selectedSlot = item.slot;
                      setTelemetry((prev) => ({ ...prev, selectedSlot: item.slot }));
                    }}
                    className={`relative flex h-11 w-11 items-center justify-center rounded-xl border transition ${
                      active
                        ? 'border-cyan-300 bg-cyan-500/25 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                        : 'border-white/10 bg-white/5 hover:border-cyan-400/40'
                    }`}
                    title={item.name}
                  >
                    <img src={item.icon} alt={item.name} className="h-8 w-8 object-contain" />
                    <span className="absolute top-0.5 left-1 text-[9px] font-bold text-slate-400">
                      {item.slot}
                    </span>
                    <span className="absolute right-1 bottom-0.5 text-[9px] font-bold text-cyan-200">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {inventoryOpen && (
            <InventoryCraftingModal
              inventory={inventory}
              onUseItem={handleUseInventorySlot}
              onDropItem={handleDropInventorySlot}
              onDeleteOneItem={handleDeleteOneInventorySlot}
              onCraft={handleCraftRecipe}
              onClose={() => setInventoryOpen(false)}
            />
          )}

          {mapOpen && (
            <WorldMapModal
              playerX={telemetry.x}
              playerZ={telemetry.z}
              buildings={buildings}
              onClose={() => setMapOpen(false)}
            />
          )}
        </>
      )}

      {/* Pause Overlay */}
      {screen === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/40 bg-[#07111e]/95 p-6 text-slate-100 shadow-2xl">
            <h2 className="text-center text-xl font-black tracking-wider text-cyan-300">
              TẠM DỪNG TRÒ CHƠI
            </h2>
            <p className="mt-1 text-center text-xs text-slate-400">
              {SEASONS[telemetry.season].label} · Ngày {telemetry.dayNumber} · {telemetry.zoneName}
            </p>

            {saveNotice && (
              <div className="mt-3 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-center text-xs font-semibold text-emerald-300">
                {saveNotice}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleResumeClick}
                className="flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
              >
                <Play className="h-4 w-4" />
                <span>Tiếp tục khám phá</span>
              </button>
              <button
                type="button"
                onClick={handleManualSave}
                className="flex items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-white/5 px-4 py-2.5 text-sm font-semibold text-cyan-200 hover:bg-cyan-500/20"
              >
                <Save className="h-4 w-4" />
                <span>Lưu trò chơi</span>
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10"
              >
                <Settings className="h-4 w-4" />
                <span>Cài đặt</span>
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="flex items-center justify-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/25"
              >
                <LogOut className="h-4 w-4" />
                <span>Về Menu chính</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
