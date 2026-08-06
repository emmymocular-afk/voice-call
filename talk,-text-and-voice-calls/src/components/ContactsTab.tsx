import React, { useState } from 'react';
import { Search, UserPlus, Phone, MessageSquare, Plus, Check, X, Sparkles, RefreshCw } from 'lucide-react';
import { Contact } from '../types';
import ContactAvatar, { getInitials, generateInitialsAvatarUrl } from './ContactAvatar';

interface ContactsTabProps {
  contacts: Contact[];
  onAddContact: (contact: Omit<Contact, 'id'>) => void;
  onSelectContactForChat: (contactId: string) => void;
  onInitiateCall: (phoneNumber: string) => void;
}

export default function ContactsTab({
  contacts,
  onAddContact,
  onSelectContactForChat,
  onInitiateCall
}: ContactsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // New Contact Form State
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newBio, setNewBio] = useState('');

  const filteredContacts = contacts.filter(contact => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    
    const nameMatch = contact.name.toLowerCase().includes(query);
    const phoneMatch = contact.phoneNumber.toLowerCase().includes(query);
    
    // Also match phone numbers if non-digit characters are stripped (e.g. typing digits directly)
    const cleanQuery = query.replace(/\D/g, '');
    const cleanPhone = contact.phoneNumber.replace(/\D/g, '');
    const cleanPhoneMatch = cleanQuery.length > 0 && cleanPhone.includes(cleanQuery);

    return nameMatch || phoneMatch || cleanPhoneMatch;
  });

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newPhone) return;

    // Generate random avatar colors from a curated theme list
    const bgColors = [
      'from-purple-400 to-indigo-600 text-white',
      'from-rose-400 to-red-600 text-white',
      'from-amber-400 to-orange-600 text-white',
      'from-emerald-400 to-teal-600 text-white',
      'from-blue-400 to-sky-600 text-white'
    ];
    const randomColor = bgColors[Math.floor(Math.random() * bgColors.length)];

    onAddContact({
      name: newName,
      phoneNumber: newPhone,
      avatarColor: randomColor,
      avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(newName)}&background=random&color=fff&bold=true&size=128`,
      status: 'online',
      bio: newBio || 'No biography written yet.',
      aiSystemInstruction: `You are ${newName}, a helpful custom contact created by the user. Speak kindly and keep your outputs under 3 sentences.`
    });

    // Reset
    setNewName('');
    setNewPhone('');
    setNewBio('');
    setIsAddingNew(false);
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/15 relative" id="contacts-tab-container">
      {/* Search Header */}
      <div className="p-4 bg-white/5 border-b border-white/10 flex gap-2 backdrop-blur-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-white/40" />
          <input
            type="text"
            placeholder="Search name or number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-9 py-2 text-sm bg-white/5 placeholder-white/40 text-white outline-none border border-white/10 focus:border-purple-400/50 focus:bg-white/10 rounded-xl transition-all"
            id="contact-search-input"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-2.5 text-white/40 hover:text-white/80 transition-colors p-0.5 rounded-full"
              title="Clear search"
              id="clear-contact-search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          onClick={() => {
            setIsAddingNew(true);
            setSelectedContact(null);
          }}
          className="p-2.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded-xl border border-purple-400/30 transition-all cursor-pointer"
          id="trigger-add-contact-form"
          title="Add New Contact"
        >
          <UserPlus className="w-5 h-5" />
        </button>
      </div>

      {/* Main Container: List or Form Overlay */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-24 scrollbar-thin">
        {isAddingNew ? (
          /* Add Contact Form Card */
          <div className="glass-card rounded-2xl p-5 shadow-xl animate-fade-in text-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-white text-sm">Create New Contact</h3>
              <button
                onClick={() => setIsAddingNew(false)}
                className="p-1 hover:bg-white/10 rounded-full text-white/40 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitNew} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-white/40 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/5 border border-white/10 focus:border-purple-400 rounded-xl focus:bg-white/10 outline-none transition-all text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-white/40 uppercase tracking-wider mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. (555) 019-2834"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/5 border border-white/10 focus:border-purple-400 rounded-xl focus:bg-white/10 outline-none transition-all text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-white/40 uppercase tracking-wider mb-1">
                  Biography / Bio
                </label>
                <textarea
                  placeholder="Describe your friend..."
                  rows={2}
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/5 border border-white/10 focus:border-purple-400 rounded-xl focus:bg-white/10 outline-none transition-all text-white resize-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-purple-500 hover:bg-purple-600 text-white font-medium rounded-xl text-xs flex justify-center items-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-98 cursor-pointer mt-2"
                id="save-new-contact"
              >
                <Check className="w-4 h-4" />
                Save to Contacts
              </button>
            </form>
          </div>
        ) : (
          /* Contact List */
          <div className="space-y-2.5">
            {filteredContacts.length === 0 ? (
              <div className="text-center py-12 text-white/40 text-sm">
                No contacts found.
              </div>
            ) : (
              filteredContacts.map(contact => (
                <div
                  key={contact.id}
                  onClick={() => setSelectedContact(contact)}
                  className="glass-card rounded-2xl p-3.5 flex items-center justify-between cursor-pointer hover:bg-white/15 hover:border-white/20 group transition-all"
                  id={`contact-list-item-${contact.id}`}
                >
                  <div className="flex items-center gap-3">
                    <ContactAvatar contact={contact} size="md" showStatus />
                    <div>
                      <h4 className="font-semibold text-sm text-white group-hover:text-purple-300 transition-colors">
                        {contact.name}
                      </h4>
                      <p className="text-xs text-white/50 font-mono mt-0.5">{contact.phoneNumber}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${
                      contact.status === 'online' ? 'bg-emerald-500' : contact.status === 'busy' ? 'bg-amber-500' : 'bg-slate-350'
                    }`} />
                    <span className="text-[10px] text-white/40 capitalize hidden sm:inline">{contact.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Selected Contact Details Modal Drawer */}
      {selectedContact && (
        <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md flex flex-col justify-end z-20 animate-fade-in">
          <div className="glass-modal rounded-t-3xl p-6 space-y-5 animate-slide-up max-h-[85%] overflow-y-auto text-white">
            {/* Header / Dismiss */}
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-4">
                <ContactAvatar contact={selectedContact} size="xl" showStatus />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white">{selectedContact.name}</h3>
                    <span className="inline-flex items-center gap-1 bg-purple-500/20 text-purple-300 text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border border-purple-400/20">
                      <Sparkles className="w-2.5 h-2.5 text-purple-300" />
                      Dynamic Avatar
                    </span>
                  </div>
                  <p className="text-xs text-white/50 font-mono mt-0.5">{selectedContact.phoneNumber}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedContact(null)}
                className="p-1.5 hover:bg-white/15 rounded-full text-white/40 hover:text-white transition-colors cursor-pointer"
                id="close-contact-modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Profile Bio details */}
            <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
              <span className="text-[10px] font-bold text-purple-300 uppercase tracking-widest block mb-1">
                Bio & Status
              </span>
              <p className="text-sm text-white/85 leading-relaxed">
                {selectedContact.bio}
              </p>
              <div className="mt-3.5 pt-3.5 border-t border-white/10 flex justify-between text-xs text-white/50 font-medium">
                <span>Call Hotline Status</span>
                <span className={`inline-flex items-center gap-1.5 font-bold ${
                  selectedContact.status === 'online' ? 'text-emerald-400' : 'text-amber-400'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    selectedContact.status === 'online' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`} />
                  {selectedContact.status === 'online' ? 'Connected (24h/7)' : 'Idle Call'}
                </span>
              </div>
            </div>

            {/* Micro Quick Actions Bottom Bar */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <button
                onClick={() => {
                  onInitiateCall(selectedContact.phoneNumber);
                  setSelectedContact(null);
                }}
                className="py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-2xl text-xs flex justify-center items-center gap-2 group cursor-pointer shadow-md transition-all active:scale-98"
                id="contact-call-btn"
              >
                <Phone className="w-4 h-4 fill-white animate-pulse" />
                Call Phone
              </button>

              <button
                onClick={() => {
                  onSelectContactForChat(selectedContact.id);
                  setSelectedContact(null);
                }}
                className="py-3 bg-purple-500 hover:bg-purple-600 text-white font-semibold rounded-2xl text-xs flex justify-center items-center gap-2 cursor-pointer shadow-md transition-all active:scale-98"
                id="contact-chat-btn"
              >
                <MessageSquare className="w-4 h-4" />
                Send Text
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
