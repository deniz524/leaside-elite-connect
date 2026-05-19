import { supabase } from './supabase';
import type { AppUser, Event, Message, Player, Team, RsvpStatus, Role } from '@/types';

// ─── Profile ────────────────────────────────────────────────────────────
export async function loadCurrentProfile(): Promise<AppUser | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  let { data } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, avatar_url, club_id, created_at')
    .eq('id', user.id)
    .maybeSingle();

  // Self-heal: if the on_auth_user_created trigger didn't fire (common when
  // users are created manually via the Supabase dashboard), create the
  // missing profile row now so the user can actually sign in.
  if (!data) {
    const { data: club } = await supabase
      .from('clubs').select('id').order('created_at', { ascending: true }).limit(1).maybeSingle();
    if (club) {
      await supabase.from('profiles').insert({
        id: user.id,
        club_id: club.id,
        email: user.email ?? '',
        full_name:
          (user.user_metadata as any)?.full_name ??
          (user.email?.split('@')[0] ?? 'Member'),
        role: 'parent' as Role,
      });
      const refetch = await supabase
        .from('profiles')
        .select('id, full_name, email, role, avatar_url, club_id, created_at')
        .eq('id', user.id)
        .maybeSingle();
      data = refetch.data;
    }
  }

  if (!data) return null;

  return {
    id: data.id,
    name: data.full_name ?? user.email ?? 'Member',
    email: data.email ?? user.email ?? '',
    role: data.role as Role,
    avatar: data.avatar_url ?? '',
    inviteCode: '',
    createdAt: (data as any).created_at ?? undefined,
  };
}

// ─── Teams ──────────────────────────────────────────────────────────────
function rowToTeam(r: any): Team {
  return { id: r.id, name: r.name, ageGroup: r.age_group, coachId: '' };
}

export async function loadAllTeams(): Promise<Team[]> {
  const { data, error } = await supabase
    .from('teams')
    .select('id, name, age_group, created_at')
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  return data.map(rowToTeam);
}

// For a parent: their kid's team. For a coach: the team they coach.
// For an admin: first team in club (admin can pick later).
export async function loadPrimaryTeamForUser(profile: AppUser): Promise<Team | null> {
  // 1. Parent → look up their kid's team
  if (profile.role === 'parent') {
    const { data } = await supabase
      .from('players')
      .select('teams!inner(id, name, age_group)')
      .eq('parent_id', profile.id)
      .limit(1)
      .maybeSingle();
    if (data && (data as any).teams) return rowToTeam((data as any).teams);
  }

  // 2. Coach → first team they coach
  if (profile.role === 'coach' || profile.role === 'head_coach') {
    const { data } = await supabase
      .from('team_coaches')
      .select('teams!inner(id, name, age_group)')
      .eq('user_id', profile.id)
      .limit(1)
      .maybeSingle();
    if (data && (data as any).teams) return rowToTeam((data as any).teams);
  }

  // 3. Admin or fallback → first team in club
  const { data } = await supabase
    .from('teams')
    .select('id, name, age_group')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  return data ? rowToTeam(data) : null;
}

// ─── Players ────────────────────────────────────────────────────────────
export async function loadPlayers(teamId: string): Promise<Player[]> {
  const { data, error } = await supabase
    .from('players')
    .select(`
      id, full_name, first_name, jersey_number, position, photo_url, team_id, parent_id,
      games_played, attendance_pct, goals, assists, effort_rating, points, attributes
    `)
    .eq('team_id', teamId)
    .order('jersey_number', { ascending: true, nullsFirst: false });

  if (error || !data) return [];

  return data.map((p) => ({
    id: p.id,
    name: p.full_name,
    firstName: p.first_name,
    jerseyNumber: p.jersey_number ?? 0,
    photo: p.photo_url ?? undefined,
    teamId: p.team_id,
    parentId: p.parent_id ?? undefined,
    stats: {
      gamesPlayed: p.games_played ?? 0,
      attendance: p.attendance_pct ?? 0,
      goals: p.goals ?? 0,
      assists: p.assists ?? 0,
      effortRating: p.effort_rating ? Number(p.effort_rating) : 0,
      skillsAssessed: 0,
    },
    attributes: (p.attributes as any) ?? { pac: 0, sho: 0, pas: 0, dri: 0, def: 0, phy: 0 },
    badges: [],
    points: p.points ?? 0,
    position: p.position ?? undefined,
  }));
}

// Admin/coach can edit any player on a team they manage.
// RLS enforces who can actually write; this just sends the patch.
export async function updatePlayer(
  playerId: string,
  patch: Partial<{
    full_name: string;
    first_name: string;
    jersey_number: number | null;
    position: string | null;
    photo_url: string | null;
    games_played: number;
    attendance_pct: number;
    goals: number;
    assists: number;
    effort_rating: number;
    points: number;
    attributes: Record<string, number>;
  }>,
): Promise<{ error?: string }> {
  const { error } = await supabase.from('players').update(patch).eq('id', playerId);
  if (error) return { error: error.message };
  return {};
}

// ─── Events + RSVPs ─────────────────────────────────────────────────────
export async function loadEvents(teamId: string): Promise<Event[]> {
  const { data: events, error } = await supabase
    .from('events')
    .select('id, team_id, type, title, starts_at, location, opponent')
    .eq('team_id', teamId)
    .order('starts_at', { ascending: true });
  if (error || !events) return [];

  const ids = events.map((e) => e.id);
  let rsvpsByEvent: Record<string, Record<string, RsvpStatus>> = {};
  if (ids.length > 0) {
    const { data: rsvps } = await supabase
      .from('event_rsvps')
      .select('event_id, player_id, status')
      .in('event_id', ids);
    (rsvps ?? []).forEach((r) => {
      rsvpsByEvent[r.event_id] ??= {};
      rsvpsByEvent[r.event_id][r.player_id] = r.status as RsvpStatus;
    });
  }

  return events.map((e) => {
    const d = new Date(e.starts_at);
    const hours = d.getHours();
    const mins = d.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const time = `${((hours + 11) % 12) + 1}:${mins.toString().padStart(2, '0')} ${ampm}`;
    return {
      id: e.id,
      teamId: e.team_id,
      type: e.type as 'practice' | 'game',
      title: e.title,
      date: e.starts_at.slice(0, 10),
      time,
      location: e.location,
      opponent: e.opponent ?? undefined,
      rsvps: rsvpsByEvent[e.id] ?? {},
    };
  });
}

export async function setRsvp(eventId: string, playerId: string, status: RsvpStatus) {
  await supabase
    .from('event_rsvps')
    .upsert({ event_id: eventId, player_id: playerId, status }, { onConflict: 'event_id,player_id' });
}

export async function createEvent(opts: {
  teamId: string;
  type: 'game' | 'practice';
  title: string;
  startsAt: string;    // ISO timestamp
  location: string;
  opponent?: string | null;
  notes?: string | null;
}): Promise<{ error?: string }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Not signed in' };
  const { error } = await supabase.from('events').insert({
    team_id:    opts.teamId,
    type:       opts.type,
    title:      opts.title.trim(),
    starts_at:  opts.startsAt,
    location:   opts.location.trim(),
    opponent:   opts.opponent?.trim() || null,
    notes:      opts.notes ?? null,
    created_by: user.id,
  });
  if (error) return { error: error.message };
  return {};
}

export async function deleteEvent(eventId: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('events').delete().eq('id', eventId);
  if (error) return { error: error.message };
  return {};
}

// ─── Messages ───────────────────────────────────────────────────────────
export async function loadMessages(teamId: string): Promise<Message[]> {
  const { data: msgs, error } = await supabase
    .from('messages')
    .select('id, team_id, sender_id, body, created_at')
    .eq('team_id', teamId)
    .order('created_at', { ascending: true })
    .limit(200);

  if (error) {
    console.error('[Chat] loadMessages error:', error);
    return [];
  }
  if (!msgs || msgs.length === 0) return [];

  // Fetch sender profiles in a second round-trip — avoids relying on the
  // PostgREST relation auto-detection which has been flaky for us.
  const senderIds = Array.from(new Set(msgs.map(m => m.sender_id)));
  const { data: profileRows } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .in('id', senderIds);
  const profileById = new Map<string, { full_name: string; role: string }>();
  (profileRows ?? []).forEach(p => profileById.set(p.id, p as any));

  return msgs.map(m => {
    const p = profileById.get(m.sender_id);
    return {
      id: m.id,
      teamId: m.team_id,
      senderId: m.sender_id,
      senderName: p?.full_name ?? 'Member',
      senderRole: (p?.role ?? 'parent') as Role,
      text: m.body,
      timestamp: m.created_at,
    };
  });
}

export async function sendMessage(teamId: string, body: string) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
  const { error } = await supabase.from('messages').insert({
    team_id: teamId,
    sender_id: user.id,
    body,
  });
  if (error) {
    console.error('[Chat] sendMessage error:', error);
    throw error;
  }
}

// ─── Reactions ──────────────────────────────────────────────────────────
export type ReactionRow = { message_id: string; user_id: string; emoji: string };

export async function loadReactionsForTeam(teamId: string): Promise<ReactionRow[]> {
  // Fetch reactions on all messages in this team in one round-trip via a join.
  const { data, error } = await supabase
    .from('message_reactions')
    .select('message_id, user_id, emoji, messages!inner(team_id)')
    .eq('messages.team_id', teamId);
  if (error || !data) return [];
  return data.map((r: any) => ({
    message_id: r.message_id,
    user_id: r.user_id,
    emoji: r.emoji,
  }));
}

export async function toggleReaction(messageId: string, emoji: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  // Check if it already exists
  const { data: existing } = await supabase
    .from('message_reactions')
    .select('message_id')
    .eq('message_id', messageId)
    .eq('user_id', user.id)
    .eq('emoji', emoji)
    .maybeSingle();
  if (existing) {
    await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', messageId)
      .eq('user_id', user.id)
      .eq('emoji', emoji);
  } else {
    await supabase.from('message_reactions').insert({
      message_id: messageId,
      user_id: user.id,
      emoji,
    });
  }
}

// ─── Self-service signup (parent + player in one go) ────────────────────
export async function signupParentWithPlayer(opts: {
  email: string;
  password: string;
  parentFullName: string;
  childFullName: string;
  childFirstName: string;
  childJersey?: number | null;
  childPosition?: string | null;
  childPhotoUrl?: string | null;
  teamId: string;
}): Promise<{ error?: string }> {
  // 1. Create the auth user. Requires "Confirm email" to be OFF in Supabase
  //    Auth settings so the user is signed in immediately.
  const { data: signupData, error: signupError } = await supabase.auth.signUp({
    email: opts.email.trim().toLowerCase(),
    password: opts.password,
    options: { data: { full_name: opts.parentFullName } },
  });
  if (signupError) return { error: signupError.message };

  const user = signupData.user;
  if (!user) {
    return { error: 'Signup did not return a user. Make sure "Confirm email" is disabled in Supabase Auth.' };
  }

  // 2. Ensure the profile row exists. The on_auth_user_created trigger usually
  //    handles this, but it can silently fail — so we upsert explicitly here.
  const { data: club } = await supabase
    .from('clubs').select('id').order('created_at', { ascending: true }).limit(1).maybeSingle();
  if (!club) {
    return { error: 'No club configured yet. Ask your admin to set one up.' };
  }
  const { error: profileError } = await supabase.from('profiles').upsert({
    id:         user.id,
    club_id:    club.id,
    full_name:  opts.parentFullName,
    email:      opts.email.trim().toLowerCase(),
    role:       'parent' as Role,
  }, { onConflict: 'id' });
  if (profileError) {
    return { error: `Account created but profile setup failed: ${profileError.message}` };
  }

  // 3. Insert the player tied to this parent + chosen team.
  const { error: playerError } = await supabase.from('players').insert({
    team_id:        opts.teamId,
    parent_id:      user.id,
    full_name:      opts.childFullName,
    first_name:     opts.childFirstName,
    jersey_number:  opts.childJersey ?? null,
    position:       opts.childPosition ?? null,
    photo_url:      opts.childPhotoUrl ?? null,
  });
  if (playerError) {
    return { error: `Account created but player record failed: ${playerError.message}` };
  }

  return {};
}

// ─── Admin: list all signups in the club ────────────────────────────────
export async function listAllProfiles() {
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  return data ?? [];
}

export async function listAllPlayers() {
  const { data } = await supabase
    .from('players')
    .select(`
      id, full_name, first_name, jersey_number, position, photo_url,
      parent_id, team_id, created_at,
      teams!inner(name),
      profiles!parent_id(full_name, email)
    `)
    .order('created_at', { ascending: false })
    .limit(200);
  return (data ?? []) as any[];
}

// ─── Storage ────────────────────────────────────────────────────────────
export async function uploadPlayerPhoto(file: File | Blob, filename: string): Promise<string | null> {
  const path = `${Date.now()}_${filename}`;
  const { error } = await supabase.storage.from('player-photos').upload(path, file, {
    upsert: false,
    contentType: (file as File).type ?? 'image/jpeg',
  });
  if (error) return null;
  const { data } = supabase.storage.from('player-photos').getPublicUrl(path);
  return data.publicUrl ?? null;
}

async function getClubIdFor(userId: string): Promise<string | null> {
  const { data } = await supabase.from('profiles').select('club_id').eq('id', userId).maybeSingle();
  return data?.club_id ?? null;
}

// ─── Teams (admin) ──────────────────────────────────────────────────────
export async function createTeam(opts: { name: string; ageGroup: string }): Promise<Team | null> {
  const profile = await loadCurrentProfile();
  if (!profile) return null;
  const clubId = await getClubIdFor(profile.id);
  if (!clubId) return null;

  const { data, error } = await supabase
    .from('teams')
    .insert({ name: opts.name, age_group: opts.ageGroup, club_id: clubId })
    .select('id, name, age_group')
    .single();
  if (error || !data) return null;
  return rowToTeam(data);
}
