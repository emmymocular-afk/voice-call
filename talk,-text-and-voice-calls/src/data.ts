import { Contact, Message, CallLog } from './types';

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: 'samantha',
    name: 'Samantha',
    phoneNumber: '+1 (555) 101-8324',
    avatarColor: 'from-cyan-400 to-teal-500 text-white',
    avatarUrl: 'https://ui-avatars.com/api/?name=Samantha&background=06b6d4&color=fff&bold=true&size=128',
    status: 'online',
    bio: 'Software engineer & tech enthusiast. Love gadget talk, code, and hot tea. ☕',
    aiSystemInstruction: "Samantha, a high-tech enthusiast, warm, energetic, and highly articulate."
  },
  {
    id: 'david',
    name: 'David',
    phoneNumber: '+1 (555) 202-9011',
    avatarColor: 'from-slate-700 to-indigo-900 text-white',
    avatarUrl: 'https://ui-avatars.com/api/?name=David&background=3b82f6&color=fff&bold=true&size=128',
    status: 'busy',
    bio: 'Professional business consultant & life advisor. Structured, poignantly formal, and analytical.',
    aiSystemInstruction: "David, a sophisticated, highly educated AI advisor. Your tone is polite, refined, poised, and slightly formal."
  },
  {
    id: 'luna',
    name: 'Luna',
    phoneNumber: '+1 (555) 303-4567',
    avatarColor: 'from-fuchsia-400 to-amber-500 text-white',
    avatarUrl: 'https://ui-avatars.com/api/?name=Luna&background=d946ef&color=fff&bold=true&size=128',
    status: 'online',
    bio: 'Whimsical artist, astronomer, and acoustic guitar player. Let\'s draw the night sky! 🌌',
    aiSystemInstruction: "Luna, an artistic, dreamy, and highly whimsical friend. Your replies are cheerful, containing a touch of wonder."
  },
  {
    id: 'concierge',
    name: 'App Service Hotline',
    phoneNumber: '555-4357', // 555-HELP
    avatarColor: 'from-emerald-400 to-blue-600 text-white',
    avatarUrl: 'https://ui-avatars.com/api/?name=App+Service+Hotline&background=10b981&color=fff&bold=true&size=128',
    status: 'online',
    bio: 'Talk, Text & Call automated service concierge. Available 24/7.',
    aiSystemInstruction: "Helpful app assistant receptionist."
  }
];

export const INITIAL_MESSAGES: Message[] = [
  {
    id: 'm1',
    contactId: 'samantha',
    sender: 'contact',
    text: "Hey! Welcome to the new communication suite. This interface is super clean! Did you check out the call button yet?",
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 3).toISOString(), // 3 hours ago
    status: 'read'
  },
  {
    id: 'm2',
    contactId: 'samantha',
    sender: 'user',
    text: "Yeah, it looks extremely modern! I'm planning to make a few voice calls soon.",
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 2.8).toISOString(),
    status: 'read'
  },
  {
    id: 'm3',
    contactId: 'samantha',
    sender: 'contact',
    text: "Awesome! Ring me up whenever you're ready, I've got my headphones on!",
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 2.5).toISOString(),
    status: 'read'
  },
  {
    id: 'm4',
    contactId: 'david',
    sender: 'contact',
    text: "Greetings. I have finalized the agenda for our upcoming strategic review. Let me know when you desire to voice consult on these modules.",
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 24).toISOString(), // 1 day ago
    status: 'read'
  },
  {
    id: 'm5',
    contactId: 'luna',
    sender: 'contact',
    text: "Did you know that tonight's moon is entering its waxing gibbous phase? It feels so mystical! ✨ Talk to you soon!",
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 8).toISOString(), // 8 hours ago
    status: 'delivered'
  }
];

export const INITIAL_CALLS: CallLog[] = [
  {
    id: 'c1',
    contactId: 'samantha',
    phoneNumber: '+1 (555) 101-8324',
    type: 'incoming',
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 2.4).toISOString(),
    duration: 142, // 2 mins 22 secs
    wasAnswered: true
  },
  {
    id: 'c2',
    contactId: 'david',
    phoneNumber: '+1 (555) 202-9011',
    type: 'outgoing',
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 28).toISOString(),
    duration: 45,
    wasAnswered: true
  },
  {
    id: 'c3',
    contactId: 'luna',
    phoneNumber: '+1 (555) 303-4567',
    type: 'missed',
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 5).toISOString(),
    duration: 0,
    wasAnswered: false
  },
  {
    id: 'c4',
    phoneNumber: '+1 (555) 999-1234', // Unknown number dial
    type: 'outgoing',
    timestamp: new Date(Date.now() - 60 * 60 * 1000 * 48).toISOString(),
    duration: 12,
    wasAnswered: false
  }
];
