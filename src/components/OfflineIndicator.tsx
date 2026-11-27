import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-16 left-0 right-0 mx-auto w-[calc(100%-24px)] max-w-[456px] z-50 flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>ऑफलाइन मोड सक्रिय है — स्थानीय कैश्ड डेटा प्रदर्शित हो रहा है।</span>
    </div>
  );
};
