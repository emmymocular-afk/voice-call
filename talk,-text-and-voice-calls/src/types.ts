export interface Message {
  id: string;
  contactId: string;
  sender: 'user' | 'contact';
  text: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
  mediaType?: 'text' | 'voice';
}

export interface Contact {
  id: string;
  name: string;
  phoneNumber: string;
  avatarColor: string;
  status: 'online' | 'offline' | 'busy';
  bio: string;
  aiSystemInstruction: string;
  avatarUrl?: string;
}

export interface CallLog {
  id: string;
  contactId?: string; // App contact if matched, otherwise just a number
  phoneNumber: string;
  type: 'incoming' | 'outgoing' | 'missed';
  timestamp: string;
  duration: number; // in seconds
  wasAnswered: boolean;
}

export interface DialKey {
  digit: string;
  letters: string;
}
