import React, { createContext, useContext, useState } from 'react';
import { AppUser, Event, FeedItem, Message, Player, RsvpStatus, Team } from '@/types';
import {
  DEMO_EVENTS,
  DEMO_FEED,
  DEMO_MESSAGES,
  DEMO_PLAYERS,
  DEMO_TEAM,
  DEMO_USERS,
} from '@/data/demo';

interface AppContextType {
  currentUser: AppUser | null;
  login: (code: string) => boolean;
  logout: () => void;
  team: Team;
  players: Player[];
  events: Event[];
  messages: Message[];
  feedItems: FeedItem[];
  getPlayerById: (id: string) => Player | undefined;
  updateRsvp: (eventId: string, playerId: string, status: RsvpStatus) => void;
  sendMessage: (text: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [events, setEvents] = useState<Event[]>(DEMO_EVENTS);
  const [messages, setMessages] = useState<Message[]>(DEMO_MESSAGES);

  const login = (code: string): boolean => {
    const user = DEMO_USERS.find(
      (u) => u.inviteCode.toLowerCase() === code.trim().toLowerCase()
    );
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  const logout = () => setCurrentUser(null);

  const getPlayerById = (id: string) => DEMO_PLAYERS.find((p) => p.id === id);

  const updateRsvp = (eventId: string, playerId: string, status: RsvpStatus) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId ? { ...e, rsvps: { ...e.rsvps, [playerId]: status } } : e
      )
    );
  };

  const sendMessage = (text: string) => {
    if (!currentUser) return;
    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      teamId: 'team-u10-elite',
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      avatar: currentUser.avatar,
      text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        login,
        logout,
        team: DEMO_TEAM,
        players: DEMO_PLAYERS,
        events,
        messages,
        feedItems: DEMO_FEED,
        getPlayerById,
        updateRsvp,
        sendMessage,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
