import React, { useState } from 'react';
import { Phone, PhoneIncoming, PhoneOutgoing, PhoneMissed, Trash2, ShieldAlert } from 'lucide-react';
import { CallLog, Contact } from '../types';

interface RecentTabProps {
  calls: CallLog[];
  contacts: Contact[];
  onInitiateCall: (phoneNumber: string) => void;
  onClearRecent: (id: string) => void;
  onClearAll: () => void;
}

export default function RecentTab({
  calls,
  contacts,
  onInitiateCall,
  onClearRecent,
  onClearAll
}: RecentTabProps) {
  const [filterType, setFilterType] = useState<'all' | 'missed'>('all');

  // Match contact with each log
  const enhancedCalls = calls.map(call => {
    let matchedContact = contacts.find(c => c.phoneNumber.replace(/\D/g, '') === call.phoneNumber.replace(/\D/g, ''));
    if (!matchedContact && call.contactId) {
      matchedContact = contacts.find(c => c.id === call.contactId);
    }
    return {
      ...call,
      contact: matchedContact
    };
  });

  const filteredCalls = enhancedCalls.filter(call => {
    if (filterType === 'missed') {
      return call.type === 'missed' || !call.wasAnswered;
    }
    return true;
  });

  const formatDuration = (seconds: number) => {
    if (seconds <= 0) return 'No Answer';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const getRelativeTime = (isoString: string) => {
    const past = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} mins ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';

    return past.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getLogIcon = (type: string, answered: boolean) => {
    if (type === 'missed' || !answered) return <PhoneMissed className="w-5 h-5 text-rose-400 flex-shrink-0" />;
    if (type === 'incoming') return <PhoneIncoming className="w-5 h-5 text-emerald-400 flex-shrink-0" />;
    return <PhoneOutgoing className="w-5 h-5 text-purple-300 flex-shrink-0" />;
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/10" id="recents-tab-container">
      {/* Tab Filter Control Bar */}
      <div className="p-4 bg-white/5 border-b border-white/10 flex items-center justify-between backdrop-blur-md">
        <div className="flex bg-white/10 p-0.5 rounded-xl border border-white/15">
          <button
            onClick={() => setFilterType('all')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all ${
              filterType === 'all' ? 'bg-white/15 text-white border border-white/10 shadow-xs' : 'text-white/60 hover:text-white'
            }`}
          >
            All Logs
          </button>
          <button
            onClick={() => setFilterType('missed')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-all ${
              filterType === 'missed' ? 'bg-white/15 text-white border border-white/10 shadow-xs' : 'text-white/60 hover:text-white'
            }`}
            id="missed-filter-btn"
          >
            Missed
          </button>
        </div>

        {calls.length > 0 && (
          <button
            onClick={onClearAll}
            className="text-xs text-rose-400 hover:text-rose-300 hover:underline font-bold tracking-wide cursor-pointer"
            id="clear-all-recents-btn"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Lists View */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5 pb-24 scrollbar-thin">
        {filteredCalls.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-white/40">
            <ShieldAlert className="w-8 h-8 text-white/30 stroke-1 block mb-2" />
            <p className="text-xs font-sans tracking-wide">Your call logs list is empty.</p>
          </div>
        ) : (
          filteredCalls.map((call) => (
            <div
              key={call.id}
              className="glass-card p-3.5 rounded-2xl flex items-center justify-between group hover:bg-white/15 hover:border-white/25 transition-all text-white shadow-md relative"
              id={`call-log-row-${call.id}`}
            >
              <div className="flex items-center gap-3.5">
                {/* Visual Icon matching state */}
                {getLogIcon(call.type, call.wasAnswered)}

                <div>
                  <h4 className={`text-xs font-bold tracking-wide ${
                    call.type === 'missed' || !call.wasAnswered ? 'text-rose-400' : 'text-white/90'
                  }`}>
                    {call.contact ? call.contact.name : call.phoneNumber}
                  </h4>
                  <div className="flex items-center gap-1.5 text-[10px] text-white/50 font-semibold mt-0.5">
                    <span className="font-mono">{getRelativeTime(call.timestamp)}</span>
                    <span>•</span>
                    <span className="font-mono">{formatDuration(call.duration)}</span>
                  </div>
                </div>
              </div>

              {/* Call Back & Remove Row */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onClearRecent(call.id)}
                  className="p-2 opacity-0 group-hover:opacity-100 text-white/40 hover:text-rose-400 hover:bg-rose-500/20 rounded-lg transition-all cursor-pointer"
                  title="Remove record"
                  id={`delete-recent-log-${call.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                <button
                  onClick={() => onInitiateCall(call.phoneNumber)}
                  className="p-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-400/35 rounded-xl transition-colors cursor-pointer"
                  title="Call back"
                  id="recents-callback-btn"
                >
                  <Phone className="w-4 h-4 fill-current" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
