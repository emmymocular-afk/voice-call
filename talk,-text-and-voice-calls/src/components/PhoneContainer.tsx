import React, { useState, useEffect } from 'react';
import { Phone, Users, Clock, MessageSquare, Wifi, Battery } from 'lucide-react';

interface PhoneContainerProps {
  children: React.ReactNode;
  activeTab: 'keypad' | 'contacts' | 'recents' | 'messages';
  onTabChange: (tab: 'keypad' | 'contacts' | 'recents' | 'messages') => void;
  isCallInProgress: boolean;
  unreadCount?: number;
}

export default function PhoneContainer({
  children,
  activeTab,
  onTabChange,
  isCallInProgress,
  unreadCount = 0
}: PhoneContainerProps) {
  const [time, setTime] = useState('');

  // Live Status Bar Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex justify-center items-center min-h-screen mesh-bg p-2 sm:p-6 select-none" id="phone-hardware-bezel-frame">
      {/* Physical Hardware Chassis */}
      <div className="relative w-full max-w-[400px] h-[780px] bg-slate-950/90 rounded-[48px] p-3.5 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.85)] border-[6px] border-slate-800/80 flex flex-col overflow-hidden">
        
        {/* Dynamic Island / Camera Notch */}
        <div className="absolute top-5 left-1/2 -translate-x-1/2 w-32 h-6 bg-black rounded-full z-50 flex items-center justify-between px-3.5">
          <div className="w-1.5 h-1.5 rounded-full bg-slate-900" />
          <div className="w-12 h-1 bg-slate-900 rounded-full" />
          <div className="w-2 h-2 rounded-full bg-slate-900 border border-indigo-950" />
        </div>

        {/* Dynamic Status Bar - Frosted Glass Version */}
        <div className="h-10 bg-white/5 border-b border-white/10 text-white/90 flex items-center justify-between px-6 pt-1 text-xs font-semibold relative z-30 select-none backdrop-blur-md">
          {/* Time display */}
          <span className="font-sans font-extrabold text-[11px] select-none tracking-wide">{time || '10:00 AM'}</span>

          {/* Icon parameters */}
          <div className="flex items-center gap-2 select-none text-white/80">
            <Wifi className="w-3.5 h-3.5" />
            <span className="text-[9px] font-sans font-black tracking-wider text-purple-300">5G</span>
            <div className="flex items-center gap-1 select-none">
              <span className="text-[9px] font-mono opacity-80">92%</span>
              <Battery className="w-4 h-4 text-emerald-400 fill-emerald-500/20" />
            </div>
          </div>
        </div>

        {/* Viewport Core Display - Frosted Glass panel */}
        <div className="flex-1 bg-slate-900/70 relative flex flex-col overflow-hidden rounded-b-[38px] border-x border-b border-white/10 backdrop-blur-xl">
          <div className="flex-1 overflow-hidden relative">
            {children}
          </div>

          {/* Navigation Bottom Dock - Frosted Glass version */}
          {!isCallInProgress && (
            <div className="h-18 bg-white/5 border-t border-white/10 flex items-center justify-around px-2 relative z-30 backdrop-blur-md shadow-[0_-5px_15px_rgba(0,0,0,0.15)]">
              {/* Recents tab button */}
              <button
                onClick={() => onTabChange('recents')}
                className={`flex flex-col items-center justify-center gap-1 px-3 py-1 cursor-pointer transition-all ${
                  activeTab === 'recents' ? 'text-purple-300 scale-105' : 'text-slate-400 hover:text-slate-200'
                }`}
                id="tab-recents-navigator"
              >
                <Clock className="w-5 h-5" />
                <span className="text-[10px] font-bold">Recents</span>
              </button>

              {/* Contacts tab button */}
              <button
                onClick={() => onTabChange('contacts')}
                className={`flex flex-col items-center justify-center gap-1 px-3 py-1 cursor-pointer transition-all ${
                  activeTab === 'contacts' ? 'text-purple-300 scale-105' : 'text-slate-400 hover:text-slate-200'
                }`}
                id="tab-contacts-navigator"
              >
                <Users className="w-5 h-5" />
                <span className="text-[10px] font-bold">Contacts</span>
              </button>

              {/* Home Dial Keypad tab button */}
              <button
                onClick={() => onTabChange('keypad')}
                className={`flex flex-col items-center justify-center gap-1 px-3 py-1 cursor-pointer transition-all ${
                  activeTab === 'keypad' ? 'text-purple-300 font-extrabold scale-105' : 'text-slate-400 hover:text-slate-200'
                }`}
                id="tab-keypad-navigator"
              >
                <div className={`p-2 rounded-full transition-colors ${activeTab === 'keypad' ? 'bg-purple-500/20 text-purple-300 border border-purple-400/30' : 'text-slate-450'}`}>
                  <Phone className="w-5 h-5 fill-current" />
                </div>
                <span className="text-[10px] font-bold leading-none mt-1">Keypad</span>
              </button>

              {/* Messages / Text chats tab button */}
              <button
                onClick={() => onTabChange('messages')}
                className={`flex flex-col items-center justify-center gap-1 px-3 py-1 cursor-pointer transition-all relative ${
                  activeTab === 'messages' ? 'text-purple-300 scale-105' : 'text-slate-400 hover:text-slate-200'
                }`}
                id="tab-messages-navigator"
              >
                <MessageSquare className="w-5 h-5" />
                <span className="text-[10px] font-bold">Messages</span>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 right-2 w-4 h-4 bg-purple-500 text-white rounded-full text-[9px] font-extrabold flex items-center justify-center animate-bounce shadow-md shadow-purple-800/50">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
