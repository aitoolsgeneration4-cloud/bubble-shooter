import { useCallback, useEffect, useState } from 'react';
import { AnimatedBubbleBackground } from './components/AnimatedBubbleBackground';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { GameScreen } from './components/GameScreen';
import { HomeScreen } from './components/HomeScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsModal } from './components/SettingsModal';
import { ShopModal } from './components/ShopModal';
import { soundManager } from './game/audio';
import {
  BOOSTER_COSTS,
  CANNON_SKINS,
  getStageById,
  TOTAL_LEVELS,
} from './game/constants';
import {
  canClaimDailyReward,
  claimDailyReward,
  loadSaveData,
  persistSaveData,
  resetSaveData,
  updateSettings,
} from './game/storage';
import type {
  CannonSkinId,
  GameSettings,
  ModalName,
  SaveData,
  ScreenName,
  SpecialBubble,
  StageId,
} from './game/types';

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenName>('home');
  const [modal, setModal] = useState<ModalName>('none');
  const [settingsTab, setSettingsTab] = useState<'general' | 'stages' | 'powers'>('general');
  const [activeLevel, setActiveLevel] = useState<number>(() => save.unlockedLevel);
  const [gamePaused, setGamePaused] = useState(false);
  const [pendingPowerArm, setPendingPowerArm] = useState<{
    kind: SpecialBubble;
    nonce: number;
  } | null>(null);

  const activeStage = getStageById(save.activeStage);

  // Sync audio manager with settings and active screen
  useEffect(() => {
    soundManager.configure(save.settings.soundEnabled, save.settings.musicEnabled);
  }, [save.settings.soundEnabled, save.settings.musicEnabled]);

  useEffect(() => {
    const shouldPlayMusic =
      screen === 'game' && !gamePaused && modal === 'none';
    soundManager.setMusicActive(shouldPlayMusic);
  }, [screen, gamePaused, modal]);

  const openSettings = useCallback(
    (tab: 'general' | 'stages' | 'powers' = 'general') => {
      soundManager.unlock();
      soundManager.playClick();
      setSettingsTab(tab);
      setModal('settings');
    },
    []
  );

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    soundManager.unlock();
    setSave((prev) => updateSettings(prev, patch));
    soundManager.playClick();
  }, []);

  const handleSelectStage = useCallback((stageId: StageId) => {
    soundManager.unlock();
    soundManager.playSwap();
    setSave((prev) => {
      const updated: SaveData = { ...prev, activeStage: stageId };
      persistSaveData(updated);
      return updated;
    });
  }, []);

  const startLevel = useCallback((levelId: number) => {
    soundManager.unlock();
    soundManager.playClick();
    setActiveLevel(Math.max(1, Math.min(TOTAL_LEVELS, levelId)));
    setModal('none');
    setGamePaused(false);
    setScreen('game');
  }, []);

  const handleJumpToStageLevel = useCallback(
    (stageId: StageId) => {
      const stage = getStageById(stageId);
      setSave((prev) => {
        const updated: SaveData = { ...prev, activeStage: stageId };
        persistSaveData(updated);
        return updated;
      });
      // Jump to first unlocked level in that stage (or level 1 of stage if unlocked)
      const targetLvl =
        save.unlockedLevel >= stage.levelRange[0]
          ? Math.min(save.unlockedLevel, stage.levelRange[1])
          : stage.levelRange[0];
      // Allow playing selected stage's starting level directly if desired
      startLevel(targetLvl);
    },
    [save.unlockedLevel, startLevel]
  );

  const handleLevelComplete = useCallback(
    (payload: {
      level: number;
      score: number;
      stars: number;
      coinsEarned: number;
      bonusScore: number;
      pops: number;
    }) => {
      setSave((prev) => {
        const prevStars = prev.levelStars[payload.level] || 0;
        const prevBest = prev.levelBestScores[payload.level] || 0;
        const updated: SaveData = {
          ...prev,
          unlockedLevel: Math.min(
            TOTAL_LEVELS,
            Math.max(prev.unlockedLevel, payload.level + 1)
          ),
          levelStars: {
            ...prev.levelStars,
            [payload.level]: Math.max(prevStars, payload.stars),
          },
          levelBestScores: {
            ...prev.levelBestScores,
            [payload.level]: Math.max(prevBest, payload.score),
          },
          highScore: Math.max(prev.highScore, payload.score),
          coins: prev.coins + payload.coinsEarned,
          totalPops: prev.totalPops + payload.pops,
        };
        persistSaveData(updated);
        return updated;
      });
    },
    []
  );

  const handleConsumeBooster = useCallback((booster: SpecialBubble) => {
    setSave((prev) => {
      const updated: SaveData = {
        ...prev,
        boosters: {
          ...prev.boosters,
          [booster]: Math.max(0, prev.boosters[booster] - 1),
        },
      };
      persistSaveData(updated);
      return updated;
    });
  }, []);

  const handleBuyBooster = useCallback(
    (kind: SpecialBubble, cost: number, qty = 1): boolean => {
      if (save.coins < cost) return false;
      soundManager.unlock();
      soundManager.playCoin();
      setSave((prev) => {
        if (prev.coins < cost) return prev;
        const updated: SaveData = {
          ...prev,
          coins: prev.coins - cost,
          boosters: {
            ...prev.boosters,
            [kind]: prev.boosters[kind] + qty,
          },
        };
        persistSaveData(updated);
        return updated;
      });
      return true;
    },
    [save.coins]
  );

  const handleBuyBundle = useCallback((): boolean => {
    const cost = BOOSTER_COSTS.starterPack;
    if (save.coins < cost) return false;
    soundManager.unlock();
    soundManager.playRainbow();
    setSave((prev) => {
      if (prev.coins < cost) return prev;
      const updated: SaveData = {
        ...prev,
        coins: prev.coins - cost,
        boosters: {
          bomb: prev.boosters.bomb + 1,
          rainbow: prev.boosters.rainbow + 1,
          fireball: prev.boosters.fireball + 1,
        },
      };
      persistSaveData(updated);
      return updated;
    });
    return true;
  }, [save.coins]);

  const handleBuyExtraShots = useCallback((): boolean => {
    const cost = BOOSTER_COSTS.continueShots;
    if (save.coins < cost) return false;
    soundManager.unlock();
    setSave((prev) => {
      if (prev.coins < cost) return prev;
      const updated: SaveData = { ...prev, coins: prev.coins - cost };
      persistSaveData(updated);
      return updated;
    });
    return true;
  }, [save.coins]);

  const handleSelectOrBuySkin = useCallback(
    (skinId: CannonSkinId): boolean => {
      const skin = CANNON_SKINS.find((s) => s.id === skinId);
      if (!skin) return false;
      soundManager.unlock();
      const alreadyOwned = save.unlockedSkins.includes(skinId);
      if (alreadyOwned) {
        soundManager.playClick();
        setSave((prev) => {
          const updated: SaveData = { ...prev, activeSkin: skinId };
          persistSaveData(updated);
          return updated;
        });
        return true;
      }
      if (save.coins < skin.cost) return false;
      soundManager.playCoin();
      setSave((prev) => {
        if (prev.coins < skin.cost) return prev;
        const updated: SaveData = {
          ...prev,
          coins: prev.coins - skin.cost,
          unlockedSkins: Array.from(new Set([...prev.unlockedSkins, skinId])),
          activeSkin: skinId,
        };
        persistSaveData(updated);
        return updated;
      });
      return true;
    },
    [save.coins, save.unlockedSkins]
  );

  const handleClaimDaily = useCallback(() => {
    soundManager.unlock();
    const res = claimDailyReward(save);
    if (!res) return null;
    soundManager.playWin();
    setSave(res.updated);
    return {
      coins: res.coins,
      booster: res.booster,
      boosterCount: res.boosterCount,
    };
  }, [save]);

  const handleResetProgress = useCallback(() => {
    soundManager.playClick();
    const fresh = resetSaveData();
    setSave(fresh);
    setActiveLevel(1);
    setScreen('home');
  }, []);

  const dailyAvailable = canClaimDailyReward(save);

  return (
    <div
      className="relative h-full w-full overflow-hidden transition-colors duration-500"
      style={{ background: activeStage.pageBg }}
    >
      {/* Ambient floating bubbles behind Home & Level Select */}
      {screen !== 'game' && <AnimatedBubbleBackground />}

      {screen === 'home' && (
        <HomeScreen
          save={save}
          dailyAvailable={dailyAvailable}
          onPlay={() => startLevel(save.unlockedLevel)}
          onOpenLevels={() => {
            soundManager.unlock();
            soundManager.playClick();
            setScreen('levels');
          }}
          onOpenStages={() => openSettings('stages')}
          onOpenShop={() => {
            soundManager.unlock();
            soundManager.playClick();
            setModal('shop');
          }}
          onOpenDaily={() => {
            soundManager.unlock();
            soundManager.playClick();
            setModal('daily');
          }}
          onOpenSettings={() => openSettings('general')}
          onToggleSound={() =>
            handleUpdateSettings({ soundEnabled: !save.settings.soundEnabled })
          }
          onToggleMusic={() =>
            handleUpdateSettings({ musicEnabled: !save.settings.musicEnabled })
          }
        />
      )}

      {screen === 'levels' && (
        <LevelSelectScreen
          save={save}
          onSelectLevel={startLevel}
          onSelectStageTheme={handleSelectStage}
          onBack={() => {
            soundManager.playClick();
            setScreen('home');
          }}
        />
      )}

      {screen === 'game' && (
        <GameScreen
          levelId={activeLevel}
          save={save}
          onLevelComplete={handleLevelComplete}
          onConsumeBooster={handleConsumeBooster}
          onBuyExtraShots={handleBuyExtraShots}
          onUpdateSettings={handleUpdateSettings}
          onOpenShop={() => {
            soundManager.playClick();
            setModal('shop');
          }}
          onOpenStages={() => openSettings('stages')}
          onOpenPowersSettings={() => openSettings('powers')}
          onOpenSettings={() => openSettings('general')}
          onGoLevels={() => {
            soundManager.playClick();
            setModal('none');
            setScreen('levels');
          }}
          onGoHome={() => {
            soundManager.playClick();
            setModal('none');
            setScreen('home');
          }}
          onNextLevel={() => startLevel(Math.min(TOTAL_LEVELS, activeLevel + 1))}
          onPauseChange={setGamePaused}
          externalPaused={modal !== 'none'}
          pendingPowerArm={pendingPowerArm}
        />
      )}

      {modal === 'daily' && (
        <DailyRewardsModal
          save={save}
          onClaim={handleClaimDaily}
          onClose={() => {
            soundManager.playClick();
            setModal('none');
          }}
        />
      )}

      {modal === 'shop' && (
        <ShopModal
          save={save}
          onBuyBooster={handleBuyBooster}
          onBuyBundle={handleBuyBundle}
          onSelectOrBuySkin={handleSelectOrBuySkin}
          onClose={() => {
            soundManager.playClick();
            setModal('none');
          }}
        />
      )}

      {modal === 'settings' && (
        <SettingsModal
          save={save}
          initialTab={settingsTab}
          inGame={screen === 'game'}
          onUpdate={handleUpdateSettings}
          onSelectStage={handleSelectStage}
          onJumpToStageLevel={handleJumpToStageLevel}
          onBuyBooster={handleBuyBooster}
          onUsePowerInGame={(kind) =>
            setPendingPowerArm({ kind, nonce: Date.now() })
          }
          onResetProgress={handleResetProgress}
          onClose={() => {
            soundManager.playClick();
            setModal('none');
          }}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}
