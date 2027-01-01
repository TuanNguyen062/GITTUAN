import React, { useEffect, useState } from 'react';
import {
  Play,
  PlusCircle,
  Users,
  FolderOpen,
  Settings,
  BookOpen,
  Info,
  ArrowLeft,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { ExoplanetSaveData, ExoplanetSettings, GraphicsQuality } from './types';
import { SEASONS, SEASON_ORDER, WEATHERS, WeatherId } from './seasonsWeather';
import { exoplanetAudio } from './exoplanetAudio';

interface ExoplanetMenuProps {
  saves: ExoplanetSaveData[];
  settings: ExoplanetSettings;
  onContinue: () => void;
  onNewGame: () => void;
  onLoadSave: (save: ExoplanetSaveData) => void;
  onDeleteSave: (id: string) => void;
  onUpdateSettings: (patch: Partial<ExoplanetSettings>) => void;
  onOpenCustomizer: () => void;
  onExitPortal: () => void;
}

type MenuModal = null | 'multiplayer' | 'load' | 'settings' | 'guide' | 'info';

const MENU_BACKGROUNDS = [
  '/assets/images/exoplanet_menu_bg.jpg',
  '/assets/images/exoplanet_canyon_sunset.jpg',
  '/assets/images/exoplanet_jungle_day.jpg',
  '/assets/images/exoplanet_night_biolum.jpg',
];

export const ExoplanetMenu: React.FC<ExoplanetMenuProps> = ({
  saves,
  settings,
  onContinue,
  onNewGame,
  onLoadSave,
  onDeleteSave,
  onUpdateSettings,
  onOpenCustomizer,
  onExitPortal,
}) => {
  const [modal, setModal] = useState<MenuModal>(null);
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBgIndex((i) => (i + 1) % MENU_BACKGROUNDS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const handleFirstInteraction = () => {
    exoplanetAudio.setVolumes(
      settings.masterVolume,
      settings.musicVolume,
      settings.sfxVolume
    );
    exoplanetAudio.startAmbient();
  };

  return (
    <div
      onPointerDown={handleFirstInteraction}
      className="relative flex min-h-screen w-full items-center overflow-hidden bg-[#040812] text-slate-100"
    >
      {/* Cinematic Cross-Fading Sci-Fi Background Slideshow */}
      {MENU_BACKGROUNDS.map((url, idx) => (
        <div
          key={url}
          className={`absolute inset-0 bg-cover bg-center transition-all duration-[2200ms] ease-in-out ${
            bgIndex === idx ? 'opacity-100 scale-105' : 'opacity-0 scale-100'
          }`}
          style={{ backgroundImage: `url('${url}')` }}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-[#030712]/95 via-[#040c1a]/75 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#030712] via-transparent to-[#030712]/60" />

      {/* Back to Portal Button */}
      <button
        type="button"
        onClick={() => {
          exoplanetAudio.stopAmbient();
          onExitPortal();
        }}
        className="absolute top-5 right-5 z-20 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/70 px-3.5 py-2 text-xs font-semibold text-slate-200 backdrop-blur-md hover:border-cyan-400/50 hover:text-cyan-200"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Về Cổng NHOM21_DETAI</span>
      </button>

      {/* Left AAA Menu Column */}
      <div className="relative z-10 mx-6 my-12 w-full max-w-lg sm:ml-14 md:ml-20">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3.5 py-1 text-[11px] font-bold tracking-widest text-cyan-300 uppercase backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
          Hành tinh X-47 · Năm 2187 · Giai đoạn 1
        </div>

        <h1 className="mt-4 text-4xl font-black tracking-tight text-white drop-shadow-[0_4px_24px_rgba(0,245,255,0.28)] sm:text-5xl">
          EXOPLANET:
          <span className="block bg-gradient-to-r from-cyan-300 via-sky-200 to-teal-300 bg-clip-text text-transparent">
            LOST FRONTIER
          </span>
        </h1>

        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
          Sau sự cố rơi tàu vũ trụ xuống hành tinh bí ẩn X-47, bạn phải sinh tồn,
          khám phá rừng phát quang, xây dựng căn cứ và tìm đường trở về.
        </p>

        <nav className="mt-7 flex flex-col gap-2.5" aria-label="Menu chính">
          <button
            type="button"
            disabled={saves.length === 0}
            onClick={onContinue}
            className={`group flex items-center justify-between rounded-xl border px-5 py-3 text-left text-sm font-bold backdrop-blur-md transition ${
              saves.length > 0
                ? 'border-cyan-400/60 bg-cyan-500/20 text-white hover:bg-cyan-400 hover:text-slate-950'
                : 'cursor-not-allowed border-white/10 bg-slate-900/50 text-slate-500'
            }`}
          >
            <span className="flex items-center gap-3">
              <Play className="h-4 w-4" />
              <span>Tiếp tục</span>
            </span>
            <span className="text-[11px] font-normal opacity-80">
              {saves.length > 0 ? saves[0].zoneName : 'Chưa có bản lưu'}
            </span>
          </button>

          <button
            type="button"
            onClick={onNewGame}
            className="flex items-center justify-between rounded-xl border border-cyan-400/45 bg-slate-950/75 px-5 py-3 text-left text-sm font-bold text-cyan-200 backdrop-blur-md transition hover:border-cyan-300 hover:bg-cyan-500/25 hover:text-white"
          >
            <span className="flex items-center gap-3">
              <PlusCircle className="h-4 w-4" />
              <span>Trò chơi mới</span>
            </span>
            <span className="text-[11px] font-normal text-cyan-300/80">Khởi tạo X-47 (500×500m)</span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomizer}
            className="flex items-center justify-between rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-5 py-2.5 text-left text-sm font-bold text-cyan-200 backdrop-blur-md transition hover:border-cyan-300 hover:bg-cyan-500/25 hover:text-white"
          >
            <span className="flex items-center gap-3">
              <UserCheck className="h-4 w-4 text-cyan-300" />
              <span>Tùy chỉnh nhân vật 3D</span>
            </span>
            <span className="text-[11px] font-normal text-cyan-300/80">Xoay 360° · Biểu cảm</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('multiplayer')}
            className="flex items-center justify-between rounded-xl border border-white/15 bg-slate-950/70 px-5 py-2.5 text-left text-sm font-semibold text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-white/10"
          >
            <span className="flex items-center gap-3">
              <Users className="h-4 w-4 text-sky-300" />
              <span>Chơi nhiều người</span>
            </span>
            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
              Giai đoạn 5
            </span>
          </button>

          <button
            type="button"
            onClick={() => setModal('load')}
            className="flex items-center justify-between rounded-xl border border-white/15 bg-slate-950/70 px-5 py-2.5 text-left text-sm font-semibold text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-white/10"
          >
            <span className="flex items-center gap-3">
              <FolderOpen className="h-4 w-4 text-emerald-300" />
              <span>Tải trò chơi</span>
            </span>
            <span className="text-[11px] text-slate-400">{saves.length} bản lưu</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('settings')}
            className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950/70 px-5 py-2.5 text-left text-sm font-semibold text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-white/10"
          >
            <Settings className="h-4 w-4 text-cyan-300" />
            <span>Cài đặt</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('guide')}
            className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950/70 px-5 py-2.5 text-left text-sm font-semibold text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-white/10"
          >
            <BookOpen className="h-4 w-4 text-violet-300" />
            <span>Hướng dẫn</span>
          </button>

          <button
            type="button"
            onClick={() => setModal('info')}
            className="flex items-center gap-3 rounded-xl border border-white/15 bg-slate-950/70 px-5 py-2.5 text-left text-sm font-semibold text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:bg-white/10"
          >
            <Info className="h-4 w-4 text-amber-300" />
            <span>Thông tin game</span>
          </button>
        </nav>
      </div>

      {/* Sub-Modals */}
      {modal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-cyan-400/40 bg-[#07111e] p-6 text-slate-100 shadow-2xl">
            <button
              type="button"
              onClick={() => setModal(null)}
              className="absolute top-4 right-4 rounded-lg bg-white/10 p-1.5 text-slate-300 hover:bg-rose-500/40 hover:text-white"
              aria-label="Đóng"
            >
              <X className="h-4 w-4" />
            </button>

            {modal === 'multiplayer' && (
              <div>
                <h2 className="text-xl font-black text-cyan-300">Chơi nhiều người (Co-op 2–8 người)</h2>
                <p className="mt-2 text-sm text-slate-300">
                  Tính năng Co-op trực tuyến sử dụng Node.js + WebSocket đang được chuẩn bị cho{' '}
                  <b className="text-amber-300">Giai đoạn 5</b> sau khi hoàn thiện gameplay chơi đơn.
                </p>
                <div className="mt-4 space-y-2 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
                  <p>• Tạo phòng và tham gia bằng mã phòng riêng.</p>
                  <p>• Đồng bộ vị trí người chơi, công trình căn cứ và tài nguyên thời gian thực.</p>
                  <p>• Chat trong game và xây dựng căn cứ chung.</p>
                </div>
              </div>
            )}

            {modal === 'load' && (
              <div>
                <h2 className="text-xl font-black text-cyan-300">Tải trò chơi (IndexedDB)</h2>
                {saves.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-400">
                    Chưa có bản lưu nào. Hãy bắt đầu <b>Trò chơi mới</b> và nhấn <b>ESC → Lưu trò chơi</b>.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {saves.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-cyan-400/25 bg-white/5 p-3"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-white">{s.name}</div>
                          <div className="text-xs text-cyan-300">{s.zoneName}</div>
                          <div className="text-[11px] text-slate-400">
                            {new Date(s.savedAt).toLocaleString('vi-VN')} · Thời gian chơi:{' '}
                            {Math.round(s.playTimeSec)} giây
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setModal(null);
                              onLoadSave(s);
                            }}
                            className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-300"
                          >
                            Tải
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSave(s.id)}
                            className="rounded-lg bg-rose-500/20 p-1.5 text-rose-300 hover:bg-rose-500/40"
                            aria-label="Xóa bản lưu"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {modal === 'settings' && (
              <div className="space-y-4">
                <h2 className="text-xl font-black text-cyan-300">Cài đặt hệ thống</h2>

                <div>
                  <label className="text-xs font-bold text-slate-300">Chất lượng đồ họa</label>
                  <div className="mt-1.5 grid grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'low', label: 'Thấp' },
                        { id: 'medium', label: 'Trung bình' },
                        { id: 'high', label: 'Cao' },
                        { id: 'ultra', label: 'Ultra' },
                      ] as Array<{ id: GraphicsQuality; label: string }>
                    ).map((q) => (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => onUpdateSettings({ graphicsQuality: q.id })}
                        className={`rounded-lg border px-2 py-1.5 text-xs font-bold ${
                          settings.graphicsQuality === q.id
                            ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                            : 'border-white/15 bg-white/5 text-slate-300'
                        }`}
                      >
                        {q.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-300">Góc nhìn (FOV)</span>
                    <span className="font-mono text-cyan-300">{settings.fov}°</span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={110}
                    value={settings.fov}
                    onChange={(e) => onUpdateSettings({ fov: Number(e.target.value) })}
                    className="mt-1 w-full accent-cyan-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-300">Độ nhạy chuột</span>
                    <span className="font-mono text-cyan-300">{settings.mouseSensitivity.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2.5}
                    step={0.1}
                    value={settings.mouseSensitivity}
                    onChange={(e) =>
                      onUpdateSettings({ mouseSensitivity: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-cyan-400"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-slate-300">Âm lượng tổng</span>
                    <span className="font-mono text-cyan-300">
                      {Math.round(settings.masterVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.masterVolume}
                    onChange={(e) =>
                      onUpdateSettings({ masterVolume: Number(e.target.value) })
                    }
                    className="mt-1 w-full accent-cyan-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-slate-300">Âm lượng nhạc</span>
                      <span className="font-mono text-cyan-300">
                        {Math.round(settings.musicVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.musicVolume}
                      onChange={(e) =>
                        onUpdateSettings({ musicVolume: Number(e.target.value) })
                      }
                      className="mt-1 w-full accent-cyan-400"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-slate-300">Âm lượng hiệu ứng</span>
                      <span className="font-mono text-cyan-300">
                        {Math.round(settings.sfxVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.sfxVolume}
                      onChange={(e) =>
                        onUpdateSettings({ sfxVolume: Number(e.target.value) })
                      }
                      className="mt-1 w-full accent-cyan-400"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <input
                    type="checkbox"
                    checked={settings.invertY}
                    onChange={(e) => onUpdateSettings({ invertY: e.target.checked })}
                    className="accent-cyan-400"
                  />
                  <span>Đảo ngược trục Y của chuột</span>
                </label>

                <div className="border-t border-white/10 pt-3">
                  <h3 className="text-xs font-black tracking-wider text-cyan-300 uppercase">
                    Cài đặt Thế giới (4 Mùa & Thời tiết)
                  </h3>
                  <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-semibold text-slate-300">Số ngày mỗi mùa</label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={settings.daysPerSeason}
                        onChange={(e) =>
                          onUpdateSettings({
                            daysPerSeason: Math.max(1, Math.min(60, Number(e.target.value) || 15)),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-300">Phút thực / 1 ngày</label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={settings.minutesPerDay}
                        onChange={(e) =>
                          onUpdateSettings({
                            minutesPerDay: Math.max(1, Math.min(120, Number(e.target.value) || 40)),
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-1.5 text-white"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-300">Mùa hiện tại</label>
                      <select
                        value={settings.seasonOverride}
                        onChange={(e) =>
                          onUpdateSettings({
                            seasonOverride: e.target.value as ExoplanetSettings['seasonOverride'],
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2 py-1.5 text-white"
                      >
                        <option value="auto">Tự động theo chu kỳ</option>
                        {SEASON_ORDER.map((s) => (
                          <option key={s} value={s}>
                            {SEASONS[s].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold text-slate-300">Thời tiết</label>
                      <select
                        value={settings.weatherOverride}
                        onChange={(e) =>
                          onUpdateSettings({
                            weatherOverride: e.target.value as 'auto' | WeatherId,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-white/15 bg-slate-900 px-2 py-1.5 text-white"
                      >
                        <option value="auto">Tự động theo mùa</option>
                        {(Object.keys(WEATHERS) as WeatherId[]).map((w) => (
                          <option key={w} value={w}>
                            {WEATHERS[w].label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {modal === 'guide' && (
              <div className="space-y-3">
                <h2 className="text-xl font-black text-cyan-300">Hướng dẫn điều khiển</h2>
                <div className="flex gap-4">
                  <img
                    src="/assets/images/exoplanet_astronaut.jpg"
                    alt="Phi hành gia X-47"
                    className="h-36 w-28 rounded-xl border border-cyan-400/30 object-cover"
                  />
                  <div className="grid flex-1 grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-cyan-300">WASD</b>: Di chuyển</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-cyan-300">Chuột</b>: Xoay camera</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-cyan-300">Space</b>: Nhảy</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-cyan-300">Shift</b>: Chạy nhanh</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-cyan-300">Ctrl / C</b>: Cúi người</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-cyan-300">F</b>: Bật/tắt đèn pin</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-cyan-300">V</b>: Đổi FPS / TPS</div>
                    <div className="rounded-lg bg-white/5 p-2"><b className="text-cyan-300">ESC</b>: Tạm dừng</div>
                  </div>
                </div>
              </div>
            )}

            {modal === 'info' && (
              <div className="space-y-3">
                <h2 className="text-xl font-black text-cyan-300">Thông tin EXOPLANET: LOST FRONTIER</h2>
                <img
                  src="/assets/images/exoplanet_forest_night.jpg"
                  alt="Hành tinh X-47"
                  className="h-40 w-full rounded-xl border border-cyan-400/30 object-cover"
                />
                <p className="text-xs leading-relaxed text-slate-300">
                  Năm 2187, tàu thám hiểm Ares-IX gặp sự cố và rơi xuống hành tinh X-47.
                  Bản đồ khởi đầu rộng 500×500 mét gồm thung lũng tàu gặp nạn, rừng thực vật
                  phát quang, hồ nước tinh thể, hang động đá cổ và đồi khoáng sản.
                </p>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-300">
                  <b>Lộ trình phát triển:</b> Giai đoạn 1 (Engine 3D, Menu, Thế giới X-47, FPS/TPS, Va chạm) →
                  Giai đoạn 2 (HUD sinh tồn, Thu thập, Túi đồ 40 ô) → Giai đoạn 3 (Chế tạo, Xây căn cứ, Ngày đêm, Nhiệm vụ) →
                  Giai đoạn 4 (Sinh vật AI, Nâng cấp đồ họa) → Giai đoạn 5 (Multiplayer Co-op 2–8 người).
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
