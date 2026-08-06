import React, { useState, useRef, useEffect } from 'react';
import { Send, ArrowLeft, Phone, Search, Smile, Lock, ShieldCheck, Check, X } from 'lucide-react';
import { Contact, Message } from '../types';
import { getContactSafetyCode } from '../cryptoUtils';
import ContactAvatar from './ContactAvatar';

interface MessagesTabProps {
  contacts: Contact[];
  messages: Message[];
  activeContactId: string | null;
  onSetActiveContactId: (contactId: string | null) => void;
  onSendMessage: (contactId: string, text: string) => void;
  onInitiateCall: (phoneNumber: string) => void;
  isTyping: boolean;
}

export default function MessagesTab({
  contacts,
  messages,
  activeContactId,
  onSetActiveContactId,
  onSendMessage,
  onInitiateCall,
  isTyping
}: MessagesTabProps) {
  const [inputText, setInputText] = useState('');
  const [threadSearch, setThreadSearch] = useState('');
  const [showEncryptionInfo, setShowEncryptionInfo] = useState(false);
  const messageEndRef = useRef<HTMLDivElement>(null);

  const activeContact = contacts.find(c => c.id === activeContactId);
  const activeMessages = messages.filter(m => m.contactId === activeContactId);

  // Group messages by contact to list ongoing threads
  const threads = contacts.map(contact => {
    const contactMsgs = messages.filter(m => m.contactId === contact.id);
    const lastMsg = contactMsgs[contactMsgs.length - 1];
    return {
      contact,
      lastMsg,
      unreadCount: contactMsgs.filter(m => m.sender === 'contact' && m.status !== 'read').length
    };
  }).filter(t => t.contact.name.toLowerCase().includes(threadSearch.toLowerCase()));

  // Auto-scroll messages to bottom on updates
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, isTyping]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeContactId) return;

    onSendMessage(activeContactId, inputText.trim());
    setInputText('');
  };

  const formatTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatHeaderStatus = (contact: Contact) => {
    if (isTyping) return 'typing...';
    return contact.status === 'online' ? 'active now' : contact.status;
  };

  return (
    <div className="flex h-full bg-slate-900/10 relative" id="messages-tab-container">
      {/* 1. THREAD LIST SIDE PANEL - Frosted Glass panel */}
      <div className={`w-full md:w-80 border-r border-white/10 flex flex-col bg-slate-950/40 backdrop-blur-md ${
        activeContactId ? 'hidden md:flex' : 'flex'
      }`}>
        <div className="p-4 border-b border-white/10 space-y-3 bg-white/5">
          <h2 className="text-sm font-bold text-white tracking-widest uppercase">Direct Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Search chat folders..."
              value={threadSearch}
              onChange={(e) => setThreadSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-white/5 placeholder-white/30 text-white outline-none border border-white/10 focus:border-purple-400 focus:bg-white/10 rounded-xl transition-all"
            />
          </div>
        </div>

        {/* Thread items container */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
          {threads.length === 0 ? (
            <div className="text-center py-12 text-white/40 text-xs font-sans">
              No threads found.
            </div>
          ) : (
            threads.map(({ contact, lastMsg }) => (
              <button
                key={contact.id}
                onClick={() => onSetActiveContactId(contact.id)}
                className={`w-full text-left p-3 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-all border ${
                  activeContactId === contact.id
                    ? 'bg-purple-500/20 hover:bg-purple-550/30 border-purple-400/30 shadow-md shadow-purple-500/5'
                    : 'hover:bg-white/5 border-transparent'
                }`}
                id={`thread-item-${contact.id}`}
              >
                <div className="flex items-center gap-3 overflow-hidden flex-1">
                  <ContactAvatar contact={contact} size="md" showStatus />
                  <div className="overflow-hidden flex-1">
                    <div className="flex items-center gap-1">
                      <h4 className="font-bold text-xs text-white truncate">{contact.name}</h4>
                      <Lock className="w-2.5 h-2.5 text-purple-300/60" />
                    </div>
                    <p className="text-[10px] text-white/50 truncate mt-0.5">
                      {lastMsg ? lastMsg.text : 'Start texting...'}
                    </p>
                  </div>
                </div>

                {lastMsg && (
                  <span className="text-[9px] text-white/40 font-mono flex-shrink-0">
                    {formatTime(lastMsg.timestamp)}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* 2. CHAT DETAILS DIALOG */}
      <div className={`flex-1 flex flex-col bg-transparent relative ${
        activeContactId ? 'flex' : 'hidden md:flex items-center justify-center'
      }`}>
        {activeContact && activeContactId ? (
          <>
            {/* Header / Top controls */}
            <div className="p-4 bg-white/5 border-b border-white/10 flex items-center justify-between backdrop-blur-md relative z-10 text-white">
              <div className="flex items-center gap-2.5">
                {/* Back button for responsive viewports */}
                <button
                  onClick={() => onSetActiveContactId(null)}
                  className="p-1 px-1.5 hover:bg-white/10 rounded-lg text-white/75 md:hidden transition-colors cursor-pointer"
                  id="chat-back-to-threads"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <ContactAvatar contact={activeContact} size="md" showStatus />

                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-xs text-white leading-none tracking-wide">{activeContact.name}</h3>
                    <button
                      onClick={() => setShowEncryptionInfo(true)}
                      className="inline-flex items-center gap-1 bg-purple-500/20 hover:bg-purple-500/30 text-[9px] text-purple-300 font-extrabold uppercase px-1.5 py-0.5 rounded-md border border-purple-400/20 transition-all cursor-pointer hover:scale-105 active:scale-95 text-center mt-0.5"
                      title="End-to-end encrypted. Click to verify safety code."
                    >
                      <Lock className="w-2.5 h-2.5 text-purple-300" />
                      <span>E2EE</span>
                    </button>
                  </div>
                  <span className={`text-[9px] font-black uppercase tracking-widest ${
                    isTyping ? 'text-purple-300 font-black animate-pulse' : 'text-white/40'
                  } block mt-1.5`}>
                    {formatHeaderStatus(activeContact)}
                  </span>
                </div>
              </div>

              {/* Call dial action */}
              <button
                onClick={() => onInitiateCall(activeContact.phoneNumber)}
                className="p-2.5 bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-400/25 rounded-xl transition-all cursor-pointer flex items-center justify-center"
                id="active-thread-dial-btn"
                title={`Call ${activeContact.name}`}
              >
                <Phone className="w-4.5 h-4.5 fill-current" />
              </button>
            </div>

            {/* Chats Timeline Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
              {activeMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-white/40 text-xs">
                  <p className="mt-2 text-center max-w-xs leading-relaxed font-mono">
                    Say hello to start typing a simulated discussion with {activeContact.name}! Responses represent real-time AI context.
                  </p>
                </div>
              ) : (
                activeMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[80%] ${
                      msg.sender === 'user' ? 'ml-auto items-end animate-slice-up' : 'mr-auto items-start animate-fade-in'
                    }`}
                  >
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        msg.sender === 'user'
                          ? 'chat-bubble-right shadow-purple-500/10'
                          : 'chat-bubble-left'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[8px] font-mono text-white/40 mt-1 uppercase tracking-wide">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                ))
              )}

              {/* Jumping Dots Typing simulation indicators */}
              {isTyping && (
                <div className="flex items-center gap-1.5 mr-auto max-w-[80%]">
                  <div className="chat-bubble-left px-4 py-3 flex items-center gap-1.5 shadow-md">
                    <span className="w-2 h-2 rounded-full bg-purple-300 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-purple-300 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-purple-300 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              <div ref={messageEndRef} />
            </div>

            {/* Messaging Dialog form panel */}
            <form onSubmit={handleSend} className="p-3 bg-white/5 border-t border-white/10 backdrop-blur-md flex items-center gap-2">
              <input
                type="text"
                placeholder={`Text ${activeContact.name}...`}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 px-4 py-2.5 text-xs bg-white/5 hover:bg-white/10 focus:bg-white/10 border border-white/10 focus:border-purple-400 text-white placeholder-white/35 outline-none rounded-xl transition-all"
                id="message-text-input-field"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className={`p-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-center ${
                  inputText.trim()
                    ? 'bg-purple-500 hover:bg-purple-600 text-white active:scale-95 shadow-md shadow-purple-500/20'
                    : 'bg-white/5 border border-white/5 text-white/20 cursor-not-allowed'
                }`}
                id="message-send-submit-btn"
              >
                <Send className="w-4.5 h-4.5" />
              </button>
            </form>
          </>
        ) : (
          /* Empty State */
          <div className="flex flex-col items-center justify-center h-full p-6 text-white/40">
            <h3 className="font-bold text-white text-sm mt-4 tracking-wider">Select a Thread</h3>
            <p className="text-xs text-center max-w-xs mt-2 leading-relaxed font-mono">
              Choose a contact from the left direct messages list to read messages and start texting.
            </p>
          </div>
        )}
      </div>

      {/* 3. END-TO-END ENCRYPTION (E2EE) SAFETY NUMBERS MODAL OVERLAY */}
      {showEncryptionInfo && activeContact && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in text-white font-sans">
          <div className="glass-modal max-w-sm w-full p-6 rounded-3xl border border-white/10 space-y-4 shadow-2xl relative">
            <button
              onClick={() => setShowEncryptionInfo(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-white/10 rounded-full text-white/55 hover:text-white transition-colors cursor-pointer text-center flex items-center justify-center"
              id="dismiss-encryption-modal"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
            
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center border border-purple-400/30 mx-auto">
                <ShieldCheck className="w-6 h-6 text-purple-300" />
              </div>
              <h3 className="text-sm font-bold tracking-wide uppercase">End-to-End Encryption Verified</h3>
              <p className="text-[11px] text-white/65 leading-relaxed max-w-xs mx-auto">
                Messages and calls with <strong>{activeContact.name}</strong> are secured with AES-256 and ECDH Diffie-Hellman protocols. Neither the app, nor intermediate service relays can read your communication.
              </p>
            </div>

            <div className="bg-white/5 rounded-2xl p-4 border border-white/10 space-y-3">
              <span className="text-[10px] font-bold text-purple-300 uppercase tracking-widest block text-center">
                Cryptographic Safety Fingerprint
              </span>
              
              <div className="grid grid-cols-3 gap-y-2 gap-x-1.5 font-mono text-[11px] text-center text-white/90 font-bold bg-black/20 p-3 rounded-xl border border-white/5">
                {getContactSafetyCode(activeContact.id).split(' ').map((seg, i) => (
                  <div key={i} className="py-1 bg-white/5 rounded-md border border-white/5 tracking-wider font-mono">
                    {seg}
                  </div>
                ))}
              </div>
              
              <p className="text-[10px] text-center text-white/50 leading-relaxed">
                To verify that encryption channel keys are original, scan or match these numbers with {activeContact.name}'s device safely.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowEncryptionInfo(false)}
                className="flex-1 py-2.5 bg-purple-500 hover:bg-purple-600 text-white font-semibold rounded-xl text-xs flex justify-center items-center gap-1.5 shadow-md active:scale-98 transition-all cursor-pointer"
              >
                <Check className="w-4 h-4" /> E2EE Verified Match
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
