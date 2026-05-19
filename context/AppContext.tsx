import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppUser, Event, FeedItem, Message, Player, RsvpStatus, Team } from '@/types';
import { supabase } from '@/lib/supabase';
import {
  loadCurrentProfile,
  loadEvents,
  loadMessages,
  loadPlayers,
  loadPrimaryTeamForUser,
  sendMessage as sendMessageQuery,
  setRsvp as setRsvpQuery,
} from '@/lib/queries';

interface AppContextType {
  // session
  currentUser: AppUser | null;
  loading: boolean;
  signInWithMagicLink: (email: string) => Promise<{ error?: string }>;
  signUpWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  signInWithPassword: (email: string, password: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;

  // domain data (scoped to the current user's primary team).
  // `team` is always set — falls back to a placeholder when none exists yet,
  // so components don't have to null-check before reading team.name etc.
  team: Team;
  players: Player[];
  events: Event[];
  messages: Message[];
  feedItems: FeedItem[];

  // mutations
  getPlayerById: (id: string) => Player | undefined;
  updateRsvp: (eventId: string, playerId: string, status: RsvpStatus) => void;
  sendMessage: (text: string) => void;

  // refresh hooks
  refreshAll: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

// Placeholder so screens that read `team.name` don't crash before a real team exists.
// Admin can create the first team from /admin; parents see this until they're assigned one.
const PLACEHOLDER_TEAM: Team = { id: '', name: 'Your Team', ageGroup: '—', coachId: '' };

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [team, setTeam] = useState<Team>(PLACEHOLDER_TEAM);
  const [players, setPlayers] = useState<Player[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  // Load everything based on the current Supabase session.
  async function hydrate() {
    setLoading(true);
    try {
      const profile = await loadCurrentProfile();
      setCurrentUser(profile);
      if (!profile) {
        setTeam(PLACEHOLDER_TEAM); setPlayers([]); setEvents([]); setMessages([]);
        return;
      }
      const t = await loadPrimaryTeamForUser(profile);
      setTeam(t ?? PLACEHOLDER_TEAM);
      if (t) {
        const [ps, es, ms] = await Promise.all([
          loadPlayers(t.id),
          loadEvents(t.id),
          loadMessages(t.id),
        ]);
        setPlayers(ps); setEvents(es); setMessages(ms);
      } else {
        setPlayers([]); setEvents([]); setMessages([]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Debug visibility while diagnosing magic-link auth
    if (typeof window !== 'undefined') {
      console.log('[Auth] mount. URL hash:', window.location.hash, 'URL search:', window.location.search);
    }
    // Listen for auth events. Supabase fires INITIAL_SESSION exactly once after
    // it finishes parsing any session from the URL hash (magic-link flow) and
    // hydrating from local storage — using it (instead of an immediate
    // getSession() call) avoids a race where the app briefly thinks the user
    // is signed out and redirects them back to /login.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('[Auth] event:', event, 'session present:', !!session, 'user:', session?.user?.email);
      if (
        event === 'INITIAL_SESSION' ||
        event === 'SIGNED_IN' ||
        event === 'SIGNED_OUT' ||
        event === 'TOKEN_REFRESHED' ||
        event === 'USER_UPDATED'
      ) {
        hydrate();
      }
    });
    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live chat: subscribe to inserts on messages table for the current team.
  useEffect(() => {
    if (!team.id) return; // skip placeholder team
    const teamId = team.id;
    let cancelled = false;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      // Attach the user's JWT to the realtime websocket so RLS lets
      // postgres_changes events through to this client.
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }
      if (cancelled) return;

      activeChannel = supabase
        .channel(`messages:team:${teamId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `team_id=eq.${teamId}` },
          async () => {
            const fresh = await loadMessages(teamId);
            setMessages(prev => {
              const temps = prev.filter(m => m.id.startsWith('temp-'));
              if (temps.length === 0) return fresh;
              const stillPending = temps.filter(t =>
                !fresh.some(f => f.senderId === t.senderId && f.text === t.text)
              );
              return [...fresh, ...stillPending];
            });
          },
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (activeChannel) supabase.removeChannel(activeChannel);
    };
  }, [team.id]);

  // ── auth actions ──
  async function signInWithMagicLink(email: string) {
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });
    return error ? { error: error.message } : {};
  }

  async function signUpWithPassword(email: string, password: string) {
    const { error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });
    return error ? { error: error.message } : {};
  }

  async function signInWithPassword(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    return error ? { error: error.message } : {};
  }

  async function logout() {
    await supabase.auth.signOut();
    // hydrate() will be called by the auth listener with profile = null
  }

  // ── domain actions ──
  function getPlayerById(id: string) {
    return players.find((p) => p.id === id);
  }

  async function updateRsvp(eventId: string, playerId: string, status: RsvpStatus) {
    // optimistic
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId ? { ...e, rsvps: { ...e.rsvps, [playerId]: status } } : e,
      ),
    );
    await setRsvpQuery(eventId, playerId, status);
  }

  async function sendMessage(text: string) {
    if (!team.id || !currentUser) return; // can't send to placeholder team
    // Optimistic append so the bubble appears instantly; the realtime
    // subscription will swap this temp row for the server row.
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimistic: Message = {
      id: tempId,
      teamId: team.id,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      text,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, optimistic]);
    try {
      await sendMessageQuery(team.id, text);
    } catch {
      setMessages(prev => prev.filter(m => m.id !== tempId));
    }
  }

  return (
    <AppContext.Provider
      value={{
        currentUser,
        loading,
        signInWithMagicLink,
        signUpWithPassword,
        signInWithPassword,
        logout,
        team,
        players,
        events,
        messages,
        feedItems: [], // club-wide feed not loaded yet; empty for now
        getPlayerById,
        updateRsvp,
        sendMessage,
        refreshAll: hydrate,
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
