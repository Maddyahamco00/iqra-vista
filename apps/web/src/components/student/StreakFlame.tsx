'use client';

import { Flame } from 'lucide-react';

interface StreakFlameProps {
  currentStreak: number;
  isLoading: boolean;
}

export function StreakFlame({ currentStreak, isLoading }: StreakFlameProps) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 animate-pulse">
        <div className="w-8 h-8 rounded-full bg-slate-200" />
        <div className="w-16 h-5 rounded bg-slate-200" />
      </div>
    );
  }

  if (currentStreak === 0) {
    return (
      <div className="flex items-center gap-2 text-gray-400">
        <Flame className="w-6 h-6" />
        <span className="text-sm font-medium">Start your first lesson today!</span>
      </div>
    );
  }

  const flameColor =
    currentStreak >= 7 ? 'text-orange-500' : currentStreak >= 3 ? 'text-amber-500' : 'text-yellow-500';

  return (
    <div className="flex items-center gap-2" title={`${currentStreak} day streak`}>
      <Flame className={`w-6 h-6 ${flameColor}${currentStreak >= 7 ? ' animate-pulse' : ''}`} />
      <span className="text-sm font-bold text-gray-900">{currentStreak}</span>
      <span className="text-xs text-gray-500">day{currentStreak !== 1 ? 's' : ''}</span>
    </div>
  );
}
