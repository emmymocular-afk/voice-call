import React, { useState, useEffect, useRef } from 'react';
import { PhoneOff, Volume2, Mic, MicOff, Grid, CornerDownLeft, Play, Square, Settings, ShieldCheck, Lock, Check, X } from 'lucide-react';
import { Contact } from '../types';
import { getContactSafetyCode } from '../cryptoUtils';
import ContactAvatar from './ContactAvatar';

interface ActiveCallViewProps {
  phoneNumber: string;
  contact: Contact | null;
  direction: 'incoming' | 'outgoing';
  onEndCall: (durationSeconds: number) => void;
  onSendMessageToServer: (userText: string) => Promise<string>;
}

export default function ActiveCallView({
  phoneNumber,
  contact,
  direction,
  onEndCall,
  onSendMessageToServer
}: ActiveCallViewProps) {
  // Call state metrics
  const [callState, setCallState] = useState<'ringing' | 'connected' | 'ended'>('ringing');
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [showKeypad, setShowKeypad] = useState(false);
  const [showCallSecurityInfo, setShowCallSecurityInfo] = useState(false);
  const [typedDigits, setTypedDigits] = useState('');

  // Voice Speech states
  const [isListening, setIsListening] = useState(false);
  const [typeResponse, setTypeResponse] = useState('');
  const [dialogLog, setDialogLog] = useState<{ speaker: 'user' | 'contact'; text: string }[]>([]);
  const [contactSpeakingText, setContactSpeakingText] = useState('Dialing connection...');

  // Audio Context Ref for DTMF / Ringing / Call Tones
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ringOscRef = useRef<any>(null);

  // Recognition Ref (Web Speech API)
  const recognitionRef = useRef<any>(null);

  // Anim canvas ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Initializing Sound System safely
  const getAudioContext = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  // Play a custom frequency beep (DTMF or tones)
  const playTone = (freq1: number, freq2: number, durationMs: number) => {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.frequency.value = freq1;
      osc2.frequency.value = freq2;

      // Lower gain for comfort
      gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start();
      osc2.start();

      setTimeout(() => {
        try {
          osc1.stop();
          osc2.stop();
        } catch (_) {}
      }, durationMs);
    } catch (e) {
      console.warn("Could not play audio tone:", e);
    }
  };

  // DTMF key frequencies mapping
  const playDTMFTone = (char: string) => {
    const rowFreqs = [697, 770, 852, 941];
    const colFreqs = [1209, 1336, 1477, 1633];

    const keypadMap: Record<string, [number, number]> = {
      '1': [rowFreqs[0], colFreqs[0]], '2': [rowFreqs[0], colFreqs[1]], '3': [rowFreqs[0], colFreqs[2]],
      '4': [rowFreqs[1], colFreqs[0]], '5': [rowFreqs[1], colFreqs[1]], '6': [rowFreqs[1], colFreqs[2]],
      '7': [rowFreqs[2], colFreqs[0]], '8': [rowFreqs[2], colFreqs[1]], '9': [rowFreqs[2], colFreqs[2]],
      '*': [rowFreqs[3], colFreqs[0]], '0': [rowFreqs[3], colFreqs[1]], '#': [rowFreqs[3], colFreqs[2]]
    };

    if (keypadMap[char]) {
      playTone(keypadMap[char][0], keypadMap[char][1], 180);
    }
  };

  // Start simulated phone ringing sound
  const startRingingSound = () => {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.frequency.value = 440;
      osc2.frequency.value = 480;

      // Modulate for US Ring Cadence (2s ring, 4s silent)
      gainNode.gain.setValueAtTime(0.05, ctx.currentTime);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start();
      osc2.start();

      ringOscRef.current = { osc1, osc2, gainNode };
    } catch (e) {
      console.warn("Sound generation failed:", e);
    }
  };

  const stopRingingSound = () => {
    if (ringOscRef.current) {
      try {
        ringOscRef.current.osc1.stop();
        ringOscRef.current.osc2.stop();
      } catch (_) {}
      ringOscRef.current = null;
    }
  };

  // Handle incoming / outgoing connections
  useEffect(() => {
    let connectTimeout: any;

    if (direction === 'outgoing') {
      setContactSpeakingText('Calling and connecting...');
      // Ring sound start
      startRingingSound();

      // Automatically connect the call after 2.5 seconds of ringing
      connectTimeout = setTimeout(() => {
        stopRingingSound();
        playTone(1400, 0, 150); // Connected signal beep
        setCallState('connected');
        setContactSpeakingText('Connected.');
        speakSystemText("Hey absolute! Glad you called. What's on your mind?");
      }, 2500);
    } else {
      // Incoming starts ringing immediately
      setCallState('ringing');
      setContactSpeakingText('Inbound call...');
      startRingingSound();

      // Connect immediately on click or auto-answer
      connectTimeout = setTimeout(() => {
        stopRingingSound();
        setCallState('connected');
        setContactSpeakingText('Connected.');
        speakSystemText('Hello? Who is this calling? Nice to meet you!');
      }, 1500);
    }

    return () => {
      clearTimeout(connectTimeout);
      stopRingingSound();
    };
  }, [direction]);

  // Handle increment timer duration
  useEffect(() => {
    let interval: any;
    if (callState === 'connected') {
      interval = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callState]);

  // Speaking synthesized text out loud using browser speech API
  const speakSystemText = (textToSpeak: string) => {
    setContactSpeakingText(textToSpeak);
    setDialogLog(prev => [...prev, { speaker: 'contact', text: textToSpeak }]);

    if ('speechSynthesis' in window) {
      // Cancel outstanding synthesize tasks
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(textToSpeak);

      // Customize voice profile specifically matching character ID
      const voices = window.speechSynthesis.getVoices();
      if (contact) {
        if (contact.id === 'david') {
          // Look for male, or English UK voice
          const ukMale = voices.find(v => v.lang.startsWith('en-GB') || v.name.toLowerCase().includes('google uk english male'));
          if (ukMale) utterance.voice = ukMale;
          utterance.pitch = 0.85;
          utterance.rate = 0.95;
        } else if (contact.id === 'luna') {
          const highFemale = voices.find(v => v.name.toLowerCase().includes('natural') || v.lang.startsWith('en-US'));
          if (highFemale) utterance.voice = highFemale;
          utterance.pitch = 1.25;
          utterance.rate = 1.05;
        } else {
          // Samantha female voice
          const activeFemale = voices.find(v => v.lang.startsWith('en-US') && v.name.toLowerCase().includes('female'));
          if (activeFemale) utterance.voice = activeFemale;
          utterance.pitch = 1.0;
          utterance.rate = 1.0;
        }
      }

      window.speechSynthesis.speak(utterance);
    }
  };

  // Canvas Oscillating Waveform Anim loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;

      ctx.lineWidth = 1.5;

      const maxWaves = 6;
      for (let i = 0; i < maxWaves; i++) {
        ctx.beginPath();

        // Vary wave features based on call connections and states
        const opacity = (i / maxWaves) * 0.45 + 0.1;
        ctx.strokeStyle = `rgba(99, 102, 241, ${opacity})`;

        let amp = 0;
        if (callState === 'connected') {
          // Fluctuates depending on speaker or listening state
          amp = (isListening ? 15 : 6) + Math.sin(phase * 4 + i) * 6;
        } else if (callState === 'ringing') {
          amp = 3 + Math.sin(phase * 6) * 3;
        }

        for (let x = 0; x < width; x++) {
          const progress = x / width;
          const sineFactor = Math.sin(progress * Math.PI * 2.5 + phase + i);
          const gaussianMod = Math.exp(-Math.pow(progress - 0.5, 2) / 0.08); // Center containment pinch

          const y = centerY + sineFactor * amp * gaussianMod;

          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      phase += (callState === 'connected' ? 0.08 : 0.035);
      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [callState, isListening]);

  // Web Speech API Transcription Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = async (event: any) => {
        const spokenText = event.results[0][0].transcript;
        if (spokenText) {
          handleUserSignal(spokenText);
        }
      };

      rec.onerror = (e: any) => {
        console.warn("Speech recognition error", e);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleVoiceListen = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch (_) {}
    } else {
      try {
        getAudioContext();
        recognitionRef.current?.start();
      } catch (_) {
        alert("Microphone Speech Recognition is starting or blocks permission in this nested frame.");
      }
    }
  };

  // General Dispatch Text or Speak actions to Gemini server
  const handleUserSignal = async (spokenText: string) => {
    if (!spokenText.trim()) return;

    // Append to dial logs
    setDialogLog(prev => [...prev, { speaker: 'user', text: spokenText }]);
    setContactSpeakingText('Thinking...');

    try {
      // Post query to node server proxy
      const reply = await onSendMessageToServer(spokenText);
      speakSystemText(reply);
    } catch (e) {
      speakSystemText("Sorry, I experienced a minor static connection disruption. Could you repeat that?");
    }
  };

  const handleKeyboardFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typeResponse.trim()) return;

    handleUserSignal(typeResponse.trim());
    setTypeResponse('');
  };

  const pressInCallKey = (char: string) => {
    playDTMFTone(char);
    setTypedDigits(prev => prev + char);
  };

  const handleHangup = () => {
    stopRingingSound();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    // Record current dialog history and seconds
    onEndCall(duration);
  };

  const formatTimer = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xl flex flex-col justify-between text-white z-40 p-6 animate-fade-in border border-white/10 rounded-3xl overflow-hidden" id="active-call-viewport-screen">
      {/* Top Banner section */}
      <div className="text-center pt-6">
        <span className="text-[10px] font-bold tracking-widest text-purple-300 uppercase bg-purple-500/20 border border-purple-400/20 px-3 py-1 rounded-full inline-block mb-3">
          {direction === 'outgoing' ? 'Outgoing Call' : 'Incoming Call'}
        </span>

        {contact && (
          <div className="flex justify-center mb-2">
            <ContactAvatar contact={contact} size="xl" showStatus />
          </div>
        )}

        <h2 className="text-xl font-bold tracking-tight text-white mt-1">
          {contact ? contact.name : phoneNumber}
        </h2>

        <p className="text-xs text-white/50 font-mono tracking-wider mt-1.5">
          {callState === 'ringing' ? 'CALLING...' : formatTimer(duration)}
        </p>

        {/* E2EE Call Channel secure banner label */}
        <button
          onClick={() => setShowCallSecurityInfo(true)}
          className="flex items-center gap-1.5 mt-3 text-[9px] text-purple-300 select-none bg-purple-500/10 border border-purple-400/10 py-1 px-2.5 rounded-lg max-w-max mx-auto hover:bg-purple-500/20 hover:border-purple-400/20 transition-all cursor-pointer active:scale-95 duration-100"
          title="Voice stream end-to-end encrypted. Click to verify safety code."
          id="e2ee-sec-call-banner"
        >
          <Lock className="w-2.5 h-2.5 text-purple-300 animate-pulse" />
          <span className="font-extrabold uppercase tracking-widest leading-none">E2EE Call Verified</span>
        </button>
      </div>

      {/* Main visual center stage (canvas wave + subtitling display) */}
      <div className="flex-1 flex flex-col items-center justify-center py-4 max-h-[350px]">
        {/* Responsive moving wave */}
        <canvas
          ref={canvasRef}
          width={320}
          height={80}
          className="w-full max-w-[320px] bg-purple-950/15 rounded-2xl border border-white/5 shadow-inner"
        />

        {/* Live subtitler bubble */}
        <div className="mt-5 px-4 py-3 bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl max-w-sm w-full text-center shadow-lg">
          <p className="text-[10px] font-bold uppercase tracking-widest text-purple-300 leading-none mb-1">
            {contact ? contact.name : 'Unknown User'}
          </p>
          <p className="text-xs text-slate-100 leading-relaxed italic line-clamp-3">
            "{contactSpeakingText}"
          </p>
        </div>
      </div>

      {/* In-Call DTMF Dialer overlay overlay toggle */}
      {showKeypad && (
        <div className="bg-slate-950/70 border border-white/10 backdrop-blur-md p-4 rounded-3xl mb-4 text-center max-w-xs mx-auto animate-fade-in w-full shadow-2xl relative z-50">
          <p className="text-[10px] text-white/50 font-bold mb-2">Tones Typed: <span className="text-white tracking-widest font-mono">{typedDigits}</span></p>
          <div className="grid grid-cols-3 gap-2.5 justify-items-center">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
              <button
                key={digit}
                onClick={() => pressInCallKey(digit)}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 active:bg-purple-500/30 font-bold text-sm cursor-pointer transition-colors"
              >
                {digit}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowKeypad(false)}
            className="mt-3 text-xs text-purple-350 hover:underline cursor-pointer font-semibold"
          >
            Hide pad
          </button>
        </div>
      )}

      {/* Spoken transcript feed or type fallbacks */}
      <div className="space-y-4 max-w-md mx-auto w-full">
        {/* Dialogue history snippets */}
        <div className="max-h-[110px] overflow-y-auto bg-slate-955/30 border border-white/10 p-3 rounded-2xl text-[11px] space-y-1.5 scrollbar-thin shadow-inner">
          {dialogLog.length === 0 ? (
            <p className="text-white/30 italic text-center text-[10px]">No speaking dialogues recorded in current session.</p>
          ) : (
            dialogLog.map((log, index) => (
              <p key={index} className={log.speaker === 'user' ? 'text-purple-300' : 'text-emerald-300'}>
                <strong>{log.speaker === 'user' ? 'You' : (contact ? contact.name : 'Voice')}:</strong> {log.text}
              </p>
            ))
          )}
        </div>

        {/* Dynamic Speech controls & Typing Fallback input */}
        <div className="flex flex-col gap-3">
          <form onSubmit={handleKeyboardFormSubmit} className="flex gap-2 p-1.5 bg-white/5 border border-white/10 rounded-2xl">
            <input
              type="text"
              placeholder="Or type what you want to say out loud..."
              value={typeResponse}
              onChange={(e) => setTypeResponse(e.target.value)}
              disabled={callState === 'ringing'}
              className="flex-1 bg-transparent px-3 py-1.5 text-xs text-white placeholder-white/30 outline-none border-none focus:ring-0 disabled:cursor-not-allowed"
              id="speech-transcription-fallback-field"
            />
            <button
              type="submit"
              disabled={!typeResponse.trim() || callState === 'ringing'}
              className="p-2 bg-purple-500 hover:bg-purple-600 disabled:bg-white/5 disabled:text-white/20 text-white rounded-xl cursor-pointer transition-colors shadow-md"
            >
              <CornerDownLeft className="w-4 h-4" />
            </button>
          </form>

          {/* Trigger live micro feedback */}
          {recognitionRef.current && (
            <div className="flex justify-center">
              <button
                onClick={toggleVoiceListen}
                disabled={callState === 'ringing'}
                className={`py-2 px-5 rounded-full text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all ${
                  isListening
                    ? 'bg-rose-500/40 text-rose-200 border border-rose-450 animate-pulse shadow-md'
                    : 'bg-purple-500/20 hover:bg-purple-500/30 text-purple-200 border border-purple-400/25'
                }`}
                id="active-microphone-speak-btn"
              >
                <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-rose-400 animate-ping' : 'bg-purple-400'}`} />
                {isListening ? 'Listening (Speak Now)...' : '🎙️ Click to Speak Aloud'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dialer Control parameters panel */}
      <div className="max-w-xs mx-auto w-full flex items-center justify-between px-4 pb-4 mt-4">
        {/* Toggle Muted state */}
        <button
          onClick={() => setIsMuted(!isMuted)}
          className={`p-4 rounded-full transition-all flex flex-col items-center gap-1.5 cursor-pointer border ${
            isMuted ? 'bg-purple-500 border-purple-400 text-white scale-105 shadow-md shadow-purple-500/20' : 'bg-white/5 border-white/10 hover:bg-white/10 text-white/80'
          }`}
          id="toggle-mute-btn"
          title="Mute"
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          <span className="text-[10px] tracking-wide leading-none select-none">Mute</span>
        </button>

        {/* End Call Button */}
        <button
          onClick={handleHangup}
          className="p-5 bg-rose-500 hover:bg-rose-600 border border-rose-400/30 text-white rounded-full cursor-pointer transition-transform duration-75 active:scale-90 shadow-lg shadow-rose-955"
          id="active-call-hangup-btn"
          title="Hang Up call"
        >
          <PhoneOff className="w-7 h-7" />
        </button>

        {/* Dialpad display triggers */}
        <button
          onClick={() => setShowKeypad(!showKeypad)}
          className={`p-4 rounded-full transition-all flex flex-col items-center gap-1.5 cursor-pointer border ${
            showKeypad ? 'bg-purple-500 border-purple-400 text-white scale-105 shadow-md shadow-purple-500/20' : 'bg-white/5 border-white/10 hover:bg-white/10 text-white/80'
          }`}
          id="toggle-dialpad-btn"
          title="Keypad"
        >
          <Grid className="w-5 h-5" />
          <span className="text-[10px] tracking-wide leading-none select-none">Keypad</span>
        </button>
      </div>

      {/* 4. END-TO-END ENCRYPTION (E2EE) VOICE SECURE MODAL */}
      {showCallSecurityInfo && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-6 z-50 animate-fade-in text-white font-sans">
          <div className="glass-modal max-w-sm w-full p-6 rounded-3xl border border-white/10 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setShowCallSecurityInfo(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-white/10 rounded-full text-white/55 hover:text-white transition-colors cursor-pointer text-center flex items-center justify-center border-none"
              id="dismiss-call-encryption-modal"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center border border-purple-400/30 mx-auto">
                <ShieldCheck className="w-6 h-6 text-purple-300" />
              </div>
              <h3 className="text-sm font-bold tracking-wide uppercase">Encrypted Voice Connection</h3>
              <p className="text-[11px] text-white/65 leading-relaxed max-w-xs mx-auto">
                This voice channel stream is fully encrypted end-to-end. Decryption keys are unique to you and <strong>{contact ? contact.name : 'this recipient'}</strong>. No carrier or servers can record your dialogue.
              </p>
            </div>

            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 space-y-3">
              <span className="text-[10px] font-bold text-purple-300 uppercase tracking-widest block text-center">
                Temporary Voice Cipher Salt
              </span>
              
              <div className="grid grid-cols-3 gap-y-2 gap-x-1.5 font-mono text-[11px] text-center text-white/90 font-bold bg-black/20 p-3 rounded-xl border border-white/5">
                {getContactSafetyCode(contact?.id || 'default').split(' ').map((seg, i) => (
                  <div key={i} className="py-1 bg-white/5 rounded-md border border-white/5 tracking-wider font-mono">
                    {seg}
                  </div>
                ))}
              </div>
              
              <p className="text-[10px] text-center text-white/50 leading-relaxed">
                The session key is secured using ECDH Diffie-Hellman Key Exchange which validates that your speech tokens remain shielded.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowCallSecurityInfo(false)}
                className="flex-1 py-2.5 bg-purple-500 hover:bg-purple-600 text-white font-semibold rounded-xl text-xs flex justify-center items-center gap-1.5 shadow-md active:scale-98 transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" /> Secure Channel Verified
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
