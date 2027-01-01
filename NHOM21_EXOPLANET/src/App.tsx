/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AppView, StudioSettings } from './types/nexus';
import {
  loadLastView,
  loadStudioSettings,
  saveLastView,
  saveStudioSettings,
} from './services/storageSettings';
import { ambientAudio } from './services/ambientAudio';
import { HomePortal } from './components/HomePortal';
import { CompanyHQ } from './components/CompanyHQ';
import { LegacyHqView } from './components/LegacyHqView';
import { DanceStudio } from './components/DanceStudio';
import { FilmStudio } from './components/FilmStudio';
import { FilmTheaterPlayer } from './components/FilmTheaterPlayer';
import { AnimatedMovie3D } from './components/AnimatedMovie3D';
import { ExoplanetGame } from './exoplanet/ExoplanetGame';
import { ConnectionModal } from './components/ConnectionModal';

export default function App() {
  const [view, setView] = useState<AppView>(() => loadLastView());
  const [settings, setSettings] = useState<StudioSettings>(() => loadStudioSettings());
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [connModal, setConnModal] = useState<{
    open: boolean;
    name: string;
    url: string;
  }>({
    open: false,
    name: 'Nexus Unified',
    url: 'http://127.0.0.1:8765/',
  });

  const updateSettings = useCallback((patch: Partial<StudioSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveStudioSettings(next);
      return next;
    });
  }, []);

  const handleToggleAmbient = useCallback(() => {
    if (ambientPlaying) {
      ambientAudio.stop();
      setAmbientPlaying(false);
      updateSettings({ ambientMusicEnabled: false });
    } else {
      ambientAudio.start();
      setAmbientPlaying(true);
      updateSettings({ ambientMusicEnabled: true });
    }
  }, [ambientPlaying, updateSettings]);

  const handleStudioPlaybackStart = useCallback(() => {
    // Đảm bảo không có nhiều nguồn âm thanh phát đồng thời:
    // tự động tạm dừng nhạc nền hệ thống khi Dance Studio, Film Studio hoặc Rạp phim phát âm thanh.
    if (ambientAudio.active) {
      ambientAudio.stop();
      setAmbientPlaying(false);
    }
  }, []);

  const handleNavigate = useCallback(
    (nextView: AppView) => {
      setView(nextView);
      saveLastView(nextView);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if ((nextView === 'film_player' || nextView === 'film_3d' || nextView === 'exoplanet') && ambientAudio.active) {
        ambientAudio.stop();
        setAmbientPlaying(false);
      } else if (
        (nextView === 'home' || nextView === 'company') &&
        settings.ambientMusicEnabled &&
        !ambientAudio.active
      ) {
        ambientAudio.start();
        setAmbientPlaying(true);
      }
    },
    [settings.ambientMusicEnabled]
  );

  // Stop ambient audio when leaving window
  useEffect(() => {
    return () => {
      ambientAudio.stop();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#050510] text-[#EAF6FF] transition-colors duration-300">
      {view === 'home' ? (
        <HomePortal
          ambientEnabled={ambientPlaying}
          onToggleAmbient={handleToggleAmbient}
          onOpenCompany={() => handleNavigate('company')}
          onOpenDirectorHq={() => handleNavigate('hq_director')}
          onOpenChairmanHq={() => handleNavigate('hq_chairman')}
          onOpenDanceStudio={() => handleNavigate('dance')}
          onOpenFilmStudio={() => handleNavigate('film_studio')}
          onOpenTheaterPlayer={() => handleNavigate('film_player')}
          onOpenAnimatedMovie3D={() => handleNavigate('film_3d')}
          onOpenExoplanet={() => handleNavigate('exoplanet')}
          onRequestConnectionModal={(name, url) =>
            setConnModal({ open: true, name, url })
          }
        />
      ) : view === 'company' ? (
        <CompanyHQ
          ambientEnabled={ambientPlaying}
          onToggleAmbient={handleToggleAmbient}
          onGoHome={() => handleNavigate('home')}
          onOpenDirectorHq={() => handleNavigate('hq_director')}
          onOpenChairmanHq={() => handleNavigate('hq_chairman')}
          onOpenDanceStudio={() => handleNavigate('dance')}
          onOpenFilmStudio={() => handleNavigate('film_studio')}
          onOpenTheaterPlayer={() => handleNavigate('film_player')}
          onOpenAnimatedMovie3D={() => handleNavigate('film_3d')}
          onRequestConnectionModal={(name, url) =>
            setConnModal({ open: true, name, url })
          }
        />
      ) : view === 'hq_director' || view === 'hq_chairman' ? (
        <LegacyHqView
          mode={view === 'hq_director' ? 'director' : 'chairman'}
          onSelectMode={(nextMode) =>
            handleNavigate(nextMode === 'director' ? 'hq_director' : 'hq_chairman')
          }
          onGoHome={() => handleNavigate('home')}
          onOpenUnifiedCompany={() => handleNavigate('company')}
          onOpenDanceStudio={() => handleNavigate('dance')}
        />
      ) : view === 'film_studio' ? (
        <FilmStudio
          onGoHome={() => handleNavigate('home')}
          onOpenCompany={() => handleNavigate('company')}
          onOpenDanceStudio={() => handleNavigate('dance')}
          onOpenTheaterPlayer={() => handleNavigate('film_player')}
          onOpenAnimatedMovie3D={() => handleNavigate('film_3d')}
          onPlaybackStart={handleStudioPlaybackStart}
        />
      ) : view === 'film_player' ? (
        <FilmTheaterPlayer
          onGoHome={() => handleNavigate('home')}
          onOpenFilmStudio={() => handleNavigate('film_studio')}
          onOpenDanceStudio={() => handleNavigate('dance')}
          onOpenAnimatedMovie3D={() => handleNavigate('film_3d')}
          onPlaybackStart={handleStudioPlaybackStart}
        />
      ) : view === 'film_3d' ? (
        <AnimatedMovie3D
          onGoHome={() => handleNavigate('home')}
          onOpenCompany={() => handleNavigate('company')}
          onOpenDanceStudio={() => handleNavigate('dance')}
          onOpenFilmStudio={() => handleNavigate('film_studio')}
          onPlaybackStart={handleStudioPlaybackStart}
        />
      ) : view === 'exoplanet' ? (
        <ExoplanetGame onExitPortal={() => handleNavigate('home')} />
      ) : (
        <DanceStudio
          settings={settings}
          onUpdateSettings={updateSettings}
          ambientEnabled={ambientPlaying}
          onToggleAmbient={handleToggleAmbient}
          onStudioPlaybackStart={handleStudioPlaybackStart}
          onGoHome={() => handleNavigate('home')}
          onOpenCompany={() => handleNavigate('company')}
          onOpenFilmStudio={() => handleNavigate('film_studio')}
        />
      )}

      <ConnectionModal
        open={connModal.open}
        targetName={connModal.name}
        targetUrl={connModal.url}
        onClose={() => setConnModal((prev) => ({ ...prev, open: false }))}
        onOpenDanceStudio={() => handleNavigate('dance')}
      />
    </div>
  );
}
