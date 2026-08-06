import React, { useState } from 'react';
import { Phone, Delete, Plus } from 'lucide-react';
import { DialKey } from '../types';

interface KeypadTabProps {
  onInitiateCall: (phoneNumber: string) => void;
  onAddContact: (phoneNumber: string) => void;
}

const DIAL_KEYS: DialKey[] = [
  { digit: '1', letters: ' ' },
  { digit: '2', letters: 'A B C' },
  { digit: '3', letters: 'D E F' },
  { digit: '4', letters: 'G H I' },
  { digit: '5', letters: 'J K L' },
  { digit: '6', letters: 'M N O' },
  { digit: '7', letters: 'P Q R S' },
  { digit: '8', letters: 'T U V' },
  { digit: '9', letters: 'W X Y Z' },
  { digit: '*', letters: '+' },
  { digit: '0', letters: '␣' },
  { digit: '#', letters: '⇪' }
];

export default function KeypadTab({ onInitiateCall, onAddContact }: KeypadTabProps) {
  const [phoneNumber, setPhoneNumber] = useState('');

  const handleKeyPress = (digit: string) => {
    if (phoneNumber.length < 15) {
      setPhoneNumber(prev => prev + digit);
    }
  };

  const handleBackspace = () => {
    setPhoneNumber(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPhoneNumber('');
  };

  const handleCall = () => {
    if (phoneNumber.trim().length > 0) {
      onInitiateCall(phoneNumber);
      setPhoneNumber('');
    }
  };

  // Basic formatting helper for display
  const formatDisplay = (num: string) => {
    // If it is entirely digits and around 10-11 numbers, format it nicely
    const digits = num.replace(/\D/g, '');
    if (digits.length === 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    } else if (digits.length === 7) {
      return `${digits.slice(0, 3)}-${digits.slice(3)}`;
    }
    return num;
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/10 justify-between p-4" id="keypad-tab-container">
      {/* Number Display Screen - Frosted Glass design */}
      <div className="flex flex-col items-center justify-center min-h-[110px] py-4 glass-card rounded-2xl shadow-lg mb-4 text-white">
        {phoneNumber ? (
          <div className="flex flex-col items-center w-full px-4 animate-fade-in">
            <span className="text-3 shadow-sm text-3xl font-mono font-black tracking-tight text-purple-300 break-all text-center">
              {formatDisplay(phoneNumber)}
            </span>
            <div className="flex gap-3 mt-3">
              <button
                onClick={() => onAddContact(phoneNumber)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-purple-200 bg-purple-500/20 border border-purple-400/30 rounded-full hover:bg-purple-500/35 cursor-pointer transition-colors"
                id="add-contact-btn"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Contact
              </button>
              <button
                onClick={handleClear}
                className="text-xs text-white/50 hover:text-white/80 transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        ) : (
          <span className="text-white/40 font-mono text-xs tracking-wider">
            dial a number or hotline
          </span>
        )}
      </div>

      {/* Suggested Hotlines Info Bar - Glass details */}
      {!phoneNumber && (
        <div className="mb-4 p-3 bg-white/5 border border-white/10 rounded-xl text-center">
          <p className="text-[11px] text-purple-300 font-bold tracking-wide">✨ INTERACTIVE SERVICES TO DIAL:</p>
          <div className="flex flex-wrap justify-center gap-2 mt-2">
            <span className="text-[10px] bg-white/10 border border-white/10 px-2 py-0.5 rounded-full text-white cursor-pointer hover:bg-white/20 transition-all" onClick={() => setPhoneNumber('911')}>🚨 911</span>
            <span className="text-[10px] bg-white/10 border border-white/10 px-2 py-0.5 rounded-full text-white cursor-pointer hover:bg-white/20 transition-all" onClick={() => setPhoneNumber('555-5653')}>🤣 555-JOKE</span>
            <span className="text-[10px] bg-white/10 border border-white/10 px-2 py-0.5 rounded-full text-white cursor-pointer hover:bg-white/20 transition-all" onClick={() => setPhoneNumber('555-7827')}>🔮 555-STAR</span>
          </div>
        </div>
      )}

      {/* Numeric Grid - Beautiful Translucent Pills */}
      <div className="grid grid-cols-3 gap-y-3.5 gap-x-5 justify-items-center mb-4 max-w-xs mx-auto w-full">
        {DIAL_KEYS.map((key) => (
          <button
            key={key.digit}
            onClick={() => handleKeyPress(key.digit)}
            className="w-16 h-16 rounded-full glass-pill hover:bg-white/15 active:scale-95 flex flex-col items-center justify-center transition-all duration-75 cursor-pointer text-white"
            id={`dial-key-${key.digit}`}
          >
            <span className="text-2xl font-bold font-sans tracking-tight">{key.digit}</span>
            <span className="text-[8px] text-white/50 uppercase font-black tracking-widest leading-none mt-0.5 min-h-[8px]">
              {key.letters}
            </span>
          </button>
        ))}
      </div>

      {/* Control Actions Row (Backspace & Dial Button) */}
      <div className="flex items-center justify-center gap-12 pb-2">
        {/* Placeholder spacer */}
        <div className="w-12 h-12" />

        {/* Dial Circle */}
        <button
          onClick={handleCall}
          disabled={!phoneNumber}
          className={`w-16 h-16 rounded-full flex items-center justify-center cursor-pointer transition-all ${
            phoneNumber
              ? 'bg-purple-500 hover:bg-purple-600 active:scale-95 shadow-lg shadow-purple-500/20 text-white'
              : 'bg-white/5 border border-white/5 text-white/20 cursor-not-allowed'
          }`}
          id="keypad-call-trigger-btn"
        >
          <Phone className="w-7 h-7 fill-current" />
        </button>

        {/* Backspace icon */}
        <button
          onClick={handleBackspace}
          disabled={!phoneNumber}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            phoneNumber ? 'text-white/70 hover:bg-white/10' : 'text-white/20 cursor-not-allowed'
          }`}
          id="keypad-backspace-btn"
          aria-label="Backspace"
        >
          <Delete className="w-5.5 h-5.5" />
        </button>
      </div>
    </div>
  );
}
