import React, { useState } from 'react';
import { Hammer, MapPin, Package, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  BUILDING_BLUEPRINTS,
  BuildingTypeId,
  CRAFTING_RECIPES,
  ITEM_CATALOG,
} from './survivalSystems';
import { InventorySlot, PlacedBuilding } from './types';

interface InventoryCraftingModalProps {
  inventory: Array<InventorySlot | null>;
  onUseItem: (slotIndex: number) => void;
  onDropItem: (slotIndex: number) => void;
  onDeleteOneItem: (slotIndex: number) => void;
  onCraft: (recipeId: string) => void;
  onClose: () => void;
}

export const InventoryCraftingModal: React.FC<InventoryCraftingModalProps> = ({
  inventory,
  onUseItem,
  onDropItem,
  onDeleteOneItem,
  onCraft,
  onClose,
}) => {
  const [tab, setTab] = useState<'inventory' | 'crafting'>('inventory');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const countItem = (itemId: string) =>
    inventory.reduce((sum, s) => (s && s.itemId === itemId ? sum + s.count : sum), 0);

  const selectedSlot = selectedIdx !== null ? inventory[selectedIdx] : null;
  const selectedDef = selectedSlot ? ITEM_CATALOG[selectedSlot.itemId] : null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative flex max-h-[86vh] w-full max-w-4xl flex-col rounded-2xl border border-cyan-400/40 bg-[#060d18]/95 p-5 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('inventory')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === 'inventory'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Package className="h-4 w-4" />
              <span>Túi đồ (40 ô)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('crafting')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === 'crafting'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              <Hammer className="h-4 w-4" />
              <span>Chế tạo ({CRAFTING_RECIPES.length})</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 p-1.5 text-slate-300 hover:bg-rose-500/40 hover:text-white"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {tab === 'inventory' ? (
          <div className="mt-4 grid flex-1 gap-4 overflow-hidden md:grid-cols-3">
            <div className="grid grid-cols-8 gap-1.5 overflow-y-auto pr-1 md:col-span-2">
              {inventory.map((slot, idx) => {
                const def = slot ? ITEM_CATALOG[slot.itemId] : null;
                const isSel = selectedIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`group relative aspect-square rounded-xl border transition ${
                      isSel
                        ? 'border-cyan-300 bg-cyan-500/25'
                        : 'border-white/10 bg-white/5 hover:border-cyan-400/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedIdx(idx)}
                      className="flex h-full w-full items-center justify-center"
                      title={def?.name ?? `Ô trống #${idx + 1}`}
                    >
                      {def && slot && (
                        <>
                          <img src={def.icon} alt={def.name} className="h-8 w-8 object-contain" />
                          <span className="absolute right-1 bottom-0.5 text-[10px] font-bold text-cyan-200">
                            {slot.count}
                          </span>
                        </>
                      )}
                    </button>
                    {def && slot && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDropItem(idx);
                          if (selectedIdx === idx) setSelectedIdx(null);
                        }}
                        className="absolute -top-1 -right-1 hidden h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-bold text-white shadow group-hover:flex hover:bg-rose-400"
                        title={`Xóa ${def.name}`}
                        aria-label={`Xóa ${def.name}`}
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-white/5 p-4">
              {selectedDef && selectedSlot && selectedIdx !== null ? (
                <div>
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedDef.icon}
                      alt={selectedDef.name}
                      className="h-12 w-12 rounded-xl border border-cyan-400/30 bg-slate-900 p-1.5"
                    />
                    <div>
                      <h3 className="text-sm font-bold text-white">{selectedDef.name}</h3>
                      <span className="text-[10px] font-semibold text-cyan-300">
                        Độ hiếm: {selectedDef.rarity}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-300">
                    {selectedDef.description}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">
                    Số lượng: <b className="text-white">{selectedSlot.count}</b>
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    {selectedDef.restore && (
                      <button
                        type="button"
                        onClick={() => onUseItem(selectedIdx)}
                        className="rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-300"
                      >
                        Sử dụng ngay
                      </button>
                    )}
                    {selectedSlot.count > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteOneItem(selectedIdx)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/30"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Xóa 1 cái</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onDropItem(selectedIdx);
                        setSelectedIdx(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Xóa vật phẩm</span>
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Chọn một ô vật phẩm để xem thông tin chi tiết, sử dụng hoặc thả bỏ.
                </p>
              )}
              <p className="mt-4 text-[10px] text-slate-400">
                Nhấn <b>Tab</b> để đóng túi đồ · Nhấn <b>E</b> gần tài nguyên để thu thập.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid flex-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {CRAFTING_RECIPES.map((rec) => {
              const outDef = ITEM_CATALOG[rec.outputId];
              const canCraft = rec.ingredients.every(
                (ing) => countItem(ing.itemId) >= ing.count
              );
              return (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={outDef.icon}
                      alt={outDef.name}
                      className="h-11 w-11 rounded-lg border border-cyan-400/30 bg-slate-900 p-1"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">
                        {outDef.name} ×{rec.outputCount}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-[10px]">
                        {rec.ingredients.map((ing) => {
                          const have = countItem(ing.itemId);
                          const ok = have >= ing.count;
                          return (
                            <span
                              key={ing.itemId}
                              className={`rounded px-1.5 py-0.5 ${
                                ok
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-rose-500/20 text-rose-300'
                              }`}
                            >
                              {ITEM_CATALOG[ing.itemId]?.name}: {have}/{ing.count}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canCraft}
                    onClick={() => onCraft(rec.id)}
                    className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition ${
                      canCraft
                        ? 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
                        : 'cursor-not-allowed bg-white/10 text-slate-500'
                    }`}
                  >
                    Chế tạo
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

interface BuildSelectorBarProps {
  selectedType: BuildingTypeId;
  inventory: Array<InventorySlot | null>;
  onSelectType: (t: BuildingTypeId) => void;
  onClose: () => void;
}

export const BuildSelectorBar: React.FC<BuildSelectorBarProps> = ({
  selectedType,
  inventory,
  onSelectType,
  onClose,
}) => {
  const countItem = (itemId: string) =>
    inventory.reduce((sum, s) => (s && s.itemId === itemId ? sum + s.count : sum), 0);

  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-24 z-30 mx-auto max-w-4xl px-4">
      <div className="rounded-2xl border border-cyan-400/50 bg-[#060d18]/92 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-cyan-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Chế độ Xây dựng Căn cứ · Nhấn R xoay · Nhấp chuột trái để đặt</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-rose-500/40"
          >
            Thoát (B)
          </button>
        </div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {BUILDING_BLUEPRINTS.map((bp) => {
            const canAfford = bp.cost.every((c) => countItem(c.itemId) >= c.count);
            const active = selectedType === bp.id;
            return (
              <button
                key={bp.id}
                type="button"
                onClick={() => onSelectType(bp.id)}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-left transition ${
                  active
                    ? 'border-cyan-300 bg-cyan-500/25 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-cyan-400/40'
                }`}
              >
                <div className="text-[11px] font-bold">{bp.name}</div>
                <div className={`text-[9px] ${canAfford ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {bp.cost.map((c) => `${ITEM_CATALOG[c.itemId]?.name}×${c.count}`).join(', ')}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface WorldMapModalProps {
  playerX: number;
  playerZ: number;
  buildings: PlacedBuilding[];
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  playerX,
  playerZ,
  buildings,
  onClose,
}) => {
  const toPct = (v: number) => ((v + 250) / 500) * 100;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-lg rounded-2xl border border-cyan-400/45 bg-[#060d18] p-5 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2 font-bold text-cyan-300">
            <MapPin className="h-4 w-4" />
            <span>Bản đồ Hành tinh X-47 (500 × 500 m)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 p-1.5 text-slate-300 hover:bg-rose-500/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-cyan-400/30 bg-[#081924]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_65%_63%,rgba(6,182,212,0.28),transparent_22%)]" />
          {/* Landmarks */}
          {[
            { name: 'Tàu Ares-IX', x: -14, z: -18, color: 'bg-amber-400' },
            { name: 'Hồ Tinh Thể', x: 75, z: 65, color: 'bg-sky-400' },
            { name: 'Hang Động Đá Cổ', x: -105, z: 90, color: 'bg-violet-400' },
            { name: 'Đồi Khoáng Sản', x: 95, z: -85, color: 'bg-emerald-400' },
          ].map((lm) => (
            <div
              key={lm.name}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
              style={{ left: `${toPct(lm.x)}%`, top: `${toPct(lm.z)}%` }}
            >
              <span className={`inline-block h-3 w-3 rounded-full ${lm.color} shadow`} />
              <div className="mt-0.5 whitespace-nowrap rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] text-slate-200">
                {lm.name}
              </div>
            </div>
          ))}

          {/* Placed Base Buildings */}
          {buildings.map((b) => (
            <span
              key={b.id}
              className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 bg-emerald-300"
              style={{ left: `${toPct(b.x)}%`, top: `${toPct(b.z)}%` }}
              title={b.type}
            />
          ))}

          {/* Player */}
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${toPct(playerX)}%`, top: `${toPct(playerZ)}%` }}
          >
            <span className="block h-3.5 w-3.5 rounded-full border-2 border-white bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-400">
          Vị trí hiện tại: X {Math.round(playerX)}m · Z {Math.round(playerZ)}m · Nhấn <b>M</b> để đóng
        </p>
      </div>
    </div>
  );
};
