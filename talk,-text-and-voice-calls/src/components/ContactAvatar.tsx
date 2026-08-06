import React, { useState } from 'react';
import { Contact } from '../types';

interface ContactAvatarProps {
  contact: Contact;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showStatus?: boolean;
  className?: string;
}

export function getInitials(name: string): string {
  if (!name) return '??';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

/**
 * Generates an SVG Data URL avatar dynamically embedding the contact's initials with a vibrant gradient
 */
export function generateInitialsAvatarUrl(name: string, bgGradientStart: string = '#8b5cf6', bgGradientEnd: string = '#ec4899'): string {
  const initials = getInitials(name);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <defs>
      <linearGradient id="avatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgGradientStart}" />
        <stop offset="100%" stop-color="${bgGradientEnd}" />
      </linearGradient>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.3"/>
      </filter>
    </defs>
    <rect width="128" height="128" rx="64" fill="url(#avatarGrad)" />
    <circle cx="64" cy="64" r="58" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="2" />
    <text x="64" y="74" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="46" font-weight="800" fill="#ffffff" text-anchor="middle" filter="url(#shadow)" letter-spacing="1">
      ${initials}
    </text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function ContactAvatar({
  contact,
  size = 'md',
  showStatus = false,
  className = ''
}: ContactAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const initials = getInitials(contact.name);

  // Determine size classes
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-16 h-16 text-xl'
  }[size];

  const statusSizeClasses = {
    sm: 'w-2 h-2 bottom-0 right-0 border',
    md: 'w-3 h-3 bottom-0 right-0 border-2',
    lg: 'w-3.5 h-3.5 bottom-0.5 right-0.5 border-2',
    xl: 'w-4 h-4 bottom-1 right-1 border-2'
  }[size];

  // Dynamic avatar URL generation based on initials
  const dynamicGeneratedAvatar = contact.avatarUrl || 
    `https://ui-avatars.com/api/?name=${encodeURIComponent(contact.name)}&background=random&color=fff&bold=true&size=128&length=2` ||
    generateInitialsAvatarUrl(contact.name);

  return (
    <div className={`relative inline-block flex-shrink-0 ${className}`}>
      <div className={`${sizeClasses} rounded-full overflow-hidden border border-white/20 shadow-md relative bg-slate-800 flex items-center justify-center`}>
        {!imgError ? (
          <img
            src={dynamicGeneratedAvatar}
            alt={`${contact.name} Avatar`}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover select-none"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${contact.avatarColor || 'from-purple-500 to-indigo-600 text-white'} flex items-center justify-center font-bold tracking-wider uppercase`}>
            {initials}
          </div>
        )}
      </div>

      {showStatus && (
        <span
          className={`absolute ${statusSizeClasses} rounded-full border-slate-900 ${
            contact.status === 'online'
              ? 'bg-emerald-500'
              : contact.status === 'busy'
              ? 'bg-amber-500'
              : 'bg-slate-500'
          }`}
          title={`Status: ${contact.status}`}
        />
      )}
    </div>
  );
}
