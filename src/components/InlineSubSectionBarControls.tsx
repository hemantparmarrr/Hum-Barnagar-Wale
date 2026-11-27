import React from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, SlidersHorizontal, X } from 'lucide-react';

export interface SubSectionBarItem {
  id: string;
  label: string;
}

interface InlineSubSectionBarControlsProps {
  title?: string;
  items: SubSectionBarItem[];
  hiddenSubSections: string[];
  onToggleHidden?: (subId: string) => void;
  onMoveOrder?: (orderedIds: string[]) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const orderSubSectionItems = <T extends { id: string }>(
  items: T[],
  customOrder?: string[]
): T[] => {
  if (!Array.isArray(customOrder) || customOrder.length === 0) return items;
  return [...items].sort((a, b) => {
    const ia = customOrder.indexOf(a.id);
    const ib = customOrder.indexOf(b.id);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
};

export const InlineSubSectionBarTrigger: React.FC<{
  hiddenCount: number;
  isOpen: boolean;
  onClick: () => void;
  label?: string;
}> = ({ hiddenCount, isOpen, onClick, label = 'आगे-पीछे / हाइड' }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-black transition cursor-pointer shrink-0 whitespace-nowrap border min-h-[38px] ${
      isOpen || hiddenCount > 0
        ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
        : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300'
    }`}
    title="इस लाइन के सब-सेक्शन का क्रम आगे-पीछे करें या हाइड करें"
  >
    <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
    <span>{label}</span>
    {hiddenCount > 0 && (
      <span className="px-1.5 py-0.2 rounded-full bg-white text-amber-900 text-[10px] font-black tabular-nums">
        {hiddenCount}
      </span>
    )}
  </button>
);

export const InlineSubSectionBarControls: React.FC<InlineSubSectionBarControlsProps> = ({
  title = 'लेफ्ट-राइट लाइन क्रम (आगे-पीछे) व हाइड नियंत्रण',
  items,
  hiddenSubSections,
  onToggleHidden,
  onMoveOrder,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const moveItem = (idx: number, delta: -1 | 1) => {
    if (!onMoveOrder) return;
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const ids = items.map((it) => it.id);
    const tmp = ids[idx];
    ids[idx] = ids[target];
    ids[target] = tmp;
    onMoveOrder(ids);
  };

  return (
    <div className="bg-amber-50/95 border border-amber-300 rounded-2xl p-3 sm:p-3.5 space-y-2.5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] sm:text-xs font-black text-amber-950 flex items-center gap-1.5">
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700 shrink-0" />
          <span>{title}</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold cursor-pointer"
        >
          <X className="w-3 h-3" />
          <span>बंद करें</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {items.map((item, idx) => {
          const isHidden = hiddenSubSections.includes(item.id);
          return (
            <div
              key={item.id}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                isHidden
                  ? 'bg-rose-50 text-rose-900 border-rose-300'
                  : 'bg-white text-slate-900 border-slate-200'
              }`}
            >
              <span className="text-[10px] font-black text-slate-400 tabular-nums">
                #{idx + 1}
              </span>
              <span className={isHidden ? 'line-through opacity-75' : ''}>
                {item.label}
              </span>

              {onMoveOrder && (
                <div className="inline-flex items-center gap-0.5 ml-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    className="p-1 rounded-md bg-slate-100 hover:bg-amber-200 text-slate-700 disabled:opacity-30 cursor-pointer"
                    title="आगे (बाएं) करें"
                    aria-label="आगे करें"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    className="p-1 rounded-md bg-slate-100 hover:bg-amber-200 text-slate-700 disabled:opacity-30 cursor-pointer"
                    title="पीछे (दाएं) करें"
                    aria-label="पीछे करें"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}

              {onToggleHidden && (
                <button
                  type="button"
                  onClick={() => onToggleHidden(item.id)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black cursor-pointer transition ${
                    isHidden
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                >
                  {isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{isHidden ? 'दिखाएं' : 'हाइड'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
