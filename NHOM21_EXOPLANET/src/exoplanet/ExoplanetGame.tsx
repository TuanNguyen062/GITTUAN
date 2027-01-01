import React, { useCallback, useEffect, useState } from 'react';
import { ExoplanetMenu } from './ExoplanetMenu';
import { ExoplanetViewport } from './ExoplanetViewport';
import { CharacterCustomizerModal } from './CharacterCustomizerModal';
import {
  CharacterCustomization,
  loadCharacterCustomization,
  saveCharacterCustomization,
} from './HumanEngine';
import {
  deleteExoplanetSave,
  listExoplanetSaves,
  loadExoplanetSettings,
  saveExoplanetSettings,
  saveExoplanetWorld,
} from './storage';
import { SEASONS, SEASON_ORDER, WEATHERS, WeatherId } from './seasonsWeather';
import { exoplanetAudio } from './exoplanetAudio';
import {
  CameraPerspective,
  ExoplanetSaveData,
  ExoplanetScreen,
  ExoplanetSettings,
  InventorySlot,
  PlacedBuilding,
  SurvivalVitals,
} from './types';

interface ExoplanetGameProps {
  onExitPortal: () => void;
}

export const ExoplanetGame: React.FC<ExoplanetGameProps> = ({ onExitPortal }) => {
  const [screen, setScreen] = useState<ExoplanetScreen>('menu');
  const [settings, setSettings] = useState<ExoplanetSettings>(() => loadExoplanetSettings());
  const [saves, setSaves] = useState<ExoplanetSaveData[]>([]);
  const [activeSave, setActiveSave] = useState<ExoplanetSaveData | null>(null);
  const [sessionNonce, setSessionNonce] = useState(0);
  const [showPauseSettings, setShowPauseSettings] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [characterConfig, setCharacterConfig] = useState<CharacterCustomization>(() =>
    loadCharacterCustomization()
  );

  const refreshSaves = useCallback(async () => {
    const list = await listExoplanetSaves();
    setSaves(list);
  }, []);

  useEffect(() => {
    void refreshSaves();
    return () => {
      exoplanetAudio.stopAmbient();
    };
  }, [refreshSaves]);

  const handleUpdateSettings = useCallback((patch: Partial<ExoplanetSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveExoplanetSettings(next);
      exoplanetAudio.setVolumes(next.masterVolume, next.musicVolume, next.sfxVolume);
      return next;
    });
  }, []);

  const handleNewGame = () => {
    setActiveSave(null);
    setSessionNonce((n) => n + 1);
    setScreen('playing');
    exoplanetAudio.startAmbient();
  };

  const handleContinue = () => {
    if (saves.length === 0) return;
    setActiveSave(saves[0]);
    setSessionNonce((n) => n + 1);
    setScreen('playing');
    exoplanetAudio.startAmbient();
  };

  const handleLoadSave = (save: ExoplanetSaveData) => {
    setActiveSave(save);
    setSessionNonce((n) => n + 1);
    setScreen('playing');
    exoplanetAudio.startAmbient();
  };

  const handleDeleteSave = async (id: string) => {
    await deleteExoplanetSave(id);
    await refreshSaves();
  };

  const handleSaveGame = async (snapshot: {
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
  }) => {
    const saveId = activeSave?.id ?? `save_${Date.now()}`;
    const record: ExoplanetSaveData = {
      id: saveId,
      name: `Hành tinh X-47 · ${snapshot.zoneName}`,
      savedAt: Date.now(),
      playerPos: snapshot.pos,
      yaw: snapshot.yaw,
      pitch: snapshot.pitch,
      perspective: snapshot.perspective,
      flashlightOn: snapshot.flashlightOn,
      zoneName: snapshot.zoneName,
      playTimeSec: snapshot.playTimeSec,
      worldTimeSec: snapshot.worldTimeSec,
      vitals: snapshot.vitals,
      inventory: snapshot.inventory,
      buildings: snapshot.buildings,
      completedQuests: snapshot.completedQuests,
    };
    await saveExoplanetWorld(record);
    setActiveSave(record);
    await refreshSaves();
  };

  if (screen === 'menu') {
    return (
      <>
        <ExoplanetMenu
          saves={saves}
          settings={settings}
          onContinue={handleContinue}
          onNewGame={handleNewGame}
          onLoadSave={handleLoadSave}
          onDeleteSave={handleDeleteSave}
          onUpdateSettings={handleUpdateSettings}
          onOpenCustomizer={() => setCustomizerOpen(true)}
          onExitPortal={onExitPortal}
        />
        {customizerOpen && (
          <CharacterCustomizerModal
            initialConfig={characterConfig}
            onSave={(nextCfg) => {
              setCharacterConfig(nextCfg);
              saveCharacterCustomization(nextCfg);
            }}
            onClose={() => setCustomizerOpen(false)}
          />
        )}
      </>
    );
  }

  return (
    <div className="relative">
      <ExoplanetViewport
        key={sessionNonce}
        settings={settings}
        characterConfig={characterConfig}
        initialSave={activeSave}
        screen={screen}
        onPause={() => setScreen('paused')}
        onResume={() => {
          setShowPauseSettings(false);
          setScreen('playing');
        }}
        onOpenSettings={() => setShowPauseSettings(true)}
        onSaveGame={handleSaveGame}
        onExitToMenu={() => {
          setShowPauseSettings(false);
          setScreen('menu');
        }}
      />

      {/* In-Game Pause Settings Overlay */}
      {showPauseSettings && screen === 'paused' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/40 bg-[#07111e] p-6 text-slate-100 shadow-2xl">
            <h3 className="text-lg font-black text-cyan-300">Cài đặt trong game & Thế giới</h3>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <div className="flex justify-between">
                  <span className="font-bold">FOV</span>
                  <span className="text-cyan-300">{settings.fov}°</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={110}
                  value={settings.fov}
                  onChange={(e) => handleUpdateSettings({ fov: Number(e.target.value) })}
                  className="mt-1 w-full accent-cyan-400"
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <span className="font-bold">Độ nhạy chuột</span>
                  <span className="text-cyan-300">{settings.mouseSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.5}
                  step={0.1}
                  value={settings.mouseSensitivity}
                  onChange={(e) =>
                    handleUpdateSettings({ mouseSensitivity: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-cyan-400"
                />
              </div>
              <div>
                <div className="flex justify-between">
                  <span className="font-bold">Âm lượng tổng</span>
                  <span className="text-cyan-300">{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) =>
                    handleUpdateSettings({ masterVolume: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-cyan-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <label className="font-bold text-slate-300">Mùa hiện tại</label>
                  <select
                    value={settings.seasonOverride}
                    onChange={(e) =>
                      handleUpdateSettings({
                        seasonOverride: e.target.value as ExoplanetSettings['seasonOverride'],
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2 py-1.5 text-white"
                  >
                    <option value="auto">Tự động</option>
                    {SEASON_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {SEASONS[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-300">Thời tiết</label>
                  <select
                    value={settings.weatherOverride}
                    onChange={(e) =>
                      handleUpdateSettings({
                        weatherOverride: e.target.value as 'auto' | WeatherId,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2 py-1.5 text-white"
                  >
                    <option value="auto">Tự động</option>
                    {(Object.keys(WEATHERS) as WeatherId[]).map((w) => (
                      <option key={w} value={w}>
                        {WEATHERS[w].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowPauseSettings(false)}
              className="mt-5 w-full rounded-xl bg-cyan-400 py-2 text-sm font-bold text-slate-950 hover:bg-cyan-300"
            >
              Xong
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
