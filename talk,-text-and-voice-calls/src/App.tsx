import { useState, useEffect } from 'react';
import PhoneContainer from './components/PhoneContainer';
import KeypadTab from './components/KeypadTab';
import ContactsTab from './components/ContactsTab';
import MessagesTab from './components/MessagesTab';
import RecentTab from './components/RecentTab';
import ActiveCallView from './components/ActiveCallView';

import { Contact, Message, CallLog } from './types';
import { INITIAL_CONTACTS, INITIAL_MESSAGES, INITIAL_CALLS } from './data';
import { decryptText, encryptText, getContactSessionKey } from './cryptoUtils';

export default function App() {
  // Main states synchronized to local storage
  const [contacts, setContacts] = useState<Contact[]>(() => {
    const local = localStorage.getItem('vphone_contacts');
    return local ? JSON.parse(local) : INITIAL_CONTACTS;
  });

  const [messages, setMessages] = useState<Message[]>(() => {
    const local = localStorage.getItem('vphone_messages');
    if (local) {
      try {
        const parsed = JSON.parse(local) as Message[];
        return parsed.map(msg => {
          const sessionKey = getContactSessionKey(msg.contactId);
          return {
            ...msg,
            text: decryptText(msg.text, sessionKey)
          };
        });
      } catch (e) {
        console.error("Failed to decrypt local stored message history:", e);
      }
    }
    return INITIAL_MESSAGES;
  });

  const [calls, setCalls] = useState<CallLog[]>(() => {
    const local = localStorage.getItem('vphone_calls');
    return local ? JSON.parse(local) : INITIAL_CALLS;
  });

  // Navigation and thread selectors
  const [activeTab, setActiveTab] = useState<'keypad' | 'contacts' | 'recents' | 'messages'>('keypad');
  const [activeContactId, setActiveContactId] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  // Active call structures
  const [activeCall, setActiveCall] = useState<{
    phoneNumber: string;
    contact: Contact | null;
    direction: 'incoming' | 'outgoing';
    isLive: boolean;
  } | null>(null);

  // Synchronize with LocalStorage
  useEffect(() => {
    localStorage.setItem('vphone_contacts', JSON.stringify(contacts));
  }, [contacts]);

  useEffect(() => {
    const encrypted = messages.map(msg => {
      if (msg.text.startsWith('E2EE-CIPHER::')) {
        return msg;
      }
      const sessionKey = getContactSessionKey(msg.contactId);
      return {
        ...msg,
        text: encryptText(msg.text, sessionKey)
      };
    });
    localStorage.setItem('vphone_messages', JSON.stringify(encrypted));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('vphone_calls', JSON.stringify(calls));
  }, [calls]);

  // Read message logs trigger redelivery or auto-read flag
  const handleMarkThreadAsRead = (contactId: string) => {
    setMessages(prev =>
      prev.map(msg =>
        msg.contactId === contactId && msg.sender === 'contact' && msg.status !== 'read'
          ? { ...msg, status: 'read' as const }
          : msg
      )
    );
  };

  useEffect(() => {
    if (activeTab === 'messages' && activeContactId) {
      handleMarkThreadAsRead(activeContactId);
    }
  }, [activeTab, activeContactId, messages.length]);

  // Trigger outbound call placing
  const handleInitiateCall = (phoneNumber: string) => {
    // Strip spacing/formatting to easily match contacts
    const normalizedTarget = phoneNumber.replace(/\D/g, '');

    // Look for matching contact phone digits
    const matchedContact = contacts.find(c => {
      const matchDigits = c.phoneNumber.replace(/\D/g, '');
      return matchDigits === normalizedTarget || normalizedTarget.includes(matchDigits) || matchDigits.includes(normalizedTarget);
    });

    setActiveCall({
      phoneNumber,
      contact: matchedContact || null,
      direction: 'outgoing',
      isLive: true
    });
  };

  // Trigger adding custom contacts on-the-fly
  const handleAddContact = (newContactData: Omit<Contact, 'id'>) => {
    const id = 'c_' + Date.now();
    const newContact: Contact = {
      id,
      ...newContactData
    };
    setContacts(prev => [...prev, newContact]);
  };

  // Terminate full active calling view elements
  const handleEndCall = (durationSeconds: number) => {
    if (!activeCall) return;

    // Create a physical Call Log record for history
    const isAnswered = durationSeconds > 0;
    const newLog: CallLog = {
      id: 'log_' + Date.now(),
      contactId: activeCall.contact?.id,
      phoneNumber: activeCall.phoneNumber,
      type: activeCall.direction === 'outgoing' ? 'outgoing' : 'incoming',
      timestamp: new Date().toISOString(),
      duration: durationSeconds,
      wasAnswered: isAnswered
    };

    setCalls(prev => [newLog, ...prev]);
    setActiveCall(null);
  };

  // Client-to-Server Gemini communication proxy handler
  const handleCommunicateWithEndpoint = async (
    contactId: string,
    history: Message[],
    userText?: string,
    isVoiceCall = false
  ): Promise<string> => {
    try {
      const sessionKey = getContactSessionKey(contactId);

      // Encrypt user text for transit
      const encryptedUserMessage = userText ? encryptText(userText, sessionKey) : undefined;

      // Encrypt history records for transit
      const encryptedHistory = history.map(m => {
        const textToEncrypt = m.text;
        const encText = textToEncrypt.startsWith('E2EE-CIPHER::')
          ? textToEncrypt
          : encryptText(textToEncrypt, sessionKey);
        return {
          sender: m.sender,
          text: encText
        };
      });

      const payload = {
        contactId,
        userMessage: encryptedUserMessage,
        messageHistory: encryptedHistory,
        isVoiceCall
      };

      const res = await fetch('/api/communicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        throw new Error(`HTTP status signal error ${res.status}`);
      }

      const data = await res.json();
      
      // Decrypt recipient-side response
      const encryptedReply = data.encryptedText;
      if (encryptedReply) {
        return decryptText(encryptedReply, sessionKey);
      }
      return data.text || "Connection lost. Please call back.";
    } catch (e) {
      console.error("Communication with Node gateway failed:", e);
      return "Network interruption. Please check connection quality.";
    }
  };

  // Send textual messages (traditional texting thread)
  const handleSendMessage = async (contactId: string, text: string) => {
    // Append user's text immediately to the timeline
    const userMsgId = 'msg_' + Date.now();
    const userMsg: Message = {
      id: userMsgId,
      contactId,
      sender: 'user',
      text,
      timestamp: new Date().toISOString(),
      status: 'sent'
    };

    setMessages(prev => [...prev, userMsg]);
    setIsTyping(true);

    // Filter current conversation history to build context
    const threadHistory = messages.filter(m => m.contactId === contactId);

    // Call server API
    const replyText = await handleCommunicateWithEndpoint(contactId, threadHistory, text, false);

    // Simulate satisfying typing duration delay for human feel
    setTimeout(() => {
      const replyMsg: Message = {
        id: 'msg_' + (Date.now() + 1),
        contactId,
        sender: 'contact',
        text: replyText,
        timestamp: new Date().toISOString(),
        status: 'read'
      };

      setMessages(prev => [...prev, replyMsg]);
      setIsTyping(false);
    }, 1205);
  };

  // In-call proxy callback directly mapping Voice dialogue to Speech Synthesis
  const handleActiveCallSpeechStream = async (userVoiceText: string): Promise<string> => {
    if (!activeCall) return "Call disconnected.";
    const currentThread = messages.filter(m => m.contactId === (activeCall.contact?.id || ''));
    return await handleCommunicateWithEndpoint(
      activeCall.contact?.id || 'concierge',
      currentThread,
      userVoiceText,
      true
    );
  };

  // Clear call history logging
  const handleClearCallRecent = (logId: string) => {
    setCalls(prev => prev.filter(c => c.id !== logId));
  };

  const handleClearAllCalls = () => {
    setCalls([]);
  };

  // Track global unread message counter
  const globalUnreadCount = messages.filter(m => m.sender === 'contact' && m.status !== 'read').length;

  return (
    <PhoneContainer
      activeTab={activeTab}
      onTabChange={(tab) => {
        setActiveTab(tab);
        // Clear focus contact thread if jumping out
        if (tab !== 'messages') setActiveContactId(null);
      }}
      isCallInProgress={!!activeCall}
      unreadCount={globalUnreadCount}
    >
      {/* 1. IMMERSIVE IN-CALL VIEW OVERLAY LAYOUT */}
      {activeCall && (
        <ActiveCallView
          phoneNumber={activeCall.phoneNumber}
          contact={activeCall.contact}
          direction={activeCall.direction}
          onEndCall={handleEndCall}
          onSendMessageToServer={handleActiveCallSpeechStream}
        />
      )}

      {/* 2. CORE UTILITY VIEWPORT CHANNELS */}
      {!activeCall && activeTab === 'keypad' && (
        <KeypadTab
          onInitiateCall={handleInitiateCall}
          onAddContact={(num) => {
            setActiveTab('contacts');
            // Populate contact builder form numbers
            const localNumInput = document.querySelector('input[type="tel"]') as HTMLInputElement;
            if (localNumInput) {
              localNumInput.value = num;
            }
          }}
        />
      )}

      {!activeCall && activeTab === 'contacts' && (
        <ContactsTab
          contacts={contacts}
          onAddContact={handleAddContact}
          onSelectContactForChat={(cid) => {
            setActiveContactId(cid);
            setActiveTab('messages');
          }}
          onInitiateCall={handleInitiateCall}
        />
      )}

      {!activeCall && activeTab === 'messages' && (
        <MessagesTab
          contacts={contacts}
          messages={messages}
          activeContactId={activeContactId}
          onSetActiveContactId={setActiveContactId}
          onSendMessage={handleSendMessage}
          onInitiateCall={handleInitiateCall}
          isTyping={isTyping}
        />
      )}

      {!activeCall && activeTab === 'recents' && (
        <RecentTab
          calls={calls}
          contacts={contacts}
          onInitiateCall={handleInitiateCall}
          onClearRecent={handleClearCallRecent}
          onClearAll={handleClearAllCalls}
        />
      )}
    </PhoneContainer>
  );
}
