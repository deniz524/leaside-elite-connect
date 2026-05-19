import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, Pressable, Platform, ActivityIndicator, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';
import { PageHeader } from './PageHeader';
import { SectionCard } from './SectionCard';
import { Pill } from './Pill';
import {
  createTeam, listAllPlayers, listAllProfiles, loadAllTeams,
} from '@/lib/queries';
import { useApp } from '@/context/AppContext';
import type { Team } from '@/types';

type ProfileRow = {
  id: string; full_name: string; email: string; role: string; created_at: string;
};
type PlayerRow = {
  id: string; full_name: string; jersey_number: number | null; position: string | null;
  photo_url: string | null; created_at: string;
  team_id: string;
  teams: { name: string };
  profiles: { full_name: string; email: string } | null;
};

export function WebAdmin() {
  const router = useRouter();
  const { refreshAll } = useApp();
  const [teams, setTeams] = useState<Team[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Player roster filter (admin can narrow by team or search by name)
  const [playerTeamFilter, setPlayerTeamFilter] = useState<string>('all');
  const [playerSearch,     setPlayerSearch]     = useState<string>('');

  const filteredPlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    return players.filter(p => {
      if (playerTeamFilter !== 'all' && p.team_id !== playerTeamFilter) return false;
      if (!q) return true;
      const blob = `${p.full_name} ${p.position ?? ''} ${p.jersey_number ?? ''} ${p.profiles?.full_name ?? ''} ${p.profiles?.email ?? ''}`.toLowerCase();
      return blob.includes(q);
    });
  }, [players, playerTeamFilter, playerSearch]);

  // Create team form
  const [teamName, setTeamName] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);

  // Signup link copy state
  const [copied, setCopied] = useState(false);
  const signupLink = typeof window !== 'undefined'
    ? `${window.location.origin}/join`
    : '/join';

  async function refresh() {
    setLoading(true);
    const [ts, ps, pl] = await Promise.all([
      loadAllTeams(), listAllProfiles(), listAllPlayers(),
    ]);
    setTeams(ts);
    setProfiles(ps as ProfileRow[]);
    setPlayers(pl as PlayerRow[]);
    setLoading(false);
  }
  useEffect(() => { refresh(); }, []);

  async function handleCreateTeam() {
    setTeamError(null);
    if (!teamName.trim() || !ageGroup.trim()) {
      setTeamError('Both fields are required.');
      return;
    }
    setCreatingTeam(true);
    const t = await createTeam({ name: teamName.trim(), ageGroup: ageGroup.trim() });
    setCreatingTeam(false);
    if (!t) { setTeamError('Could not create team. Are you signed in as admin?'); return; }
    setTeamName(''); setAgeGroup('');
    refresh();
    refreshAll();
  }

  function copyLink() {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(signupLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <View>
      <PageHeader
        eyebrow="Staff Tools"
        title="Admin"
        subtitle="Create teams, share the signup link with parents, and track who's joined."
      />

      {/* CREATE TEAM */}
      <SectionCard title="Create a Team" eyebrow="Teams" style={{ marginBottom: 24 }}>
        <View style={styles.row}>
          <View style={{ flex: 2 }}>
            <Text style={styles.label}>Team name</Text>
            <TextInput
              value={teamName}
              onChangeText={setTeamName}
              placeholder="e.g. U10 Elite"
              placeholderTextColor={LIGHT.inkDim}
              style={styles.input}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Age group</Text>
            <TextInput
              value={ageGroup}
              onChangeText={setAgeGroup}
              placeholder="U10"
              placeholderTextColor={LIGHT.inkDim}
              style={styles.input}
            />
          </View>
          <View style={{ justifyContent: 'flex-end' }}>
            <Pressable
              onPress={handleCreateTeam}
              disabled={creatingTeam}
              style={({ hovered }: any) => [
                styles.primaryBtn, hovered && styles.primaryBtnHover,
                creatingTeam && { opacity: 0.6 },
              ]}
            >
              <Ionicons name="add" size={15} color="#fff" />
              <Text style={styles.primaryBtnText}>{creatingTeam ? 'Creating…' : 'Create Team'}</Text>
            </Pressable>
          </View>
        </View>
        {teamError ? <Text style={styles.error}>{teamError}</Text> : null}

        <View style={{ height: 18 }} />
        <Text style={styles.sectionMini}>EXISTING TEAMS</Text>
        {loading ? (
          <ActivityIndicator color={LIGHT.gold} />
        ) : teams.length === 0 ? (
          <Text style={styles.empty}>No teams yet — create the first one above.</Text>
        ) : (
          <View style={{ marginTop: 6, gap: 6 }}>
            {teams.map((t) => (
              <View key={t.id} style={styles.listRow}>
                <View style={styles.listIcon}>
                  <Ionicons name="people" size={14} color={LIGHT.goldDeep} />
                </View>
                <Text style={styles.listTitle}>{t.name}</Text>
                <Text style={styles.listSub}>{t.ageGroup}</Text>
              </View>
            ))}
          </View>
        )}
      </SectionCard>

      {/* SIGNUP LINK */}
      <SectionCard title="Share the Signup Link" eyebrow="Onboarding" style={{ marginBottom: 24 }}>
        <Text style={styles.helper}>
          Send this link to any parent — they create their account, add their child, and pick a team. The signup shows up here automatically.
        </Text>

        <View style={styles.linkBox}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.linkLabel}>Public signup link</Text>
            <Text style={styles.linkUrl} numberOfLines={1}>{signupLink}</Text>
          </View>
          <Pressable
            onPress={copyLink}
            style={({ hovered }: any) => [styles.copyBtn, hovered && styles.copyBtnHover]}
          >
            <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color={LIGHT.ink} />
            <Text style={styles.copyText}>{copied ? 'Copied' : 'Copy link'}</Text>
          </Pressable>
        </View>
      </SectionCard>

      {/* RECENT SIGNUPS */}
      <SectionCard title="Members" eyebrow={`${profiles.length} accounts`} bodyPadding={false} style={{ marginBottom: 24 }}>
        {loading ? (
          <View style={{ padding: 32, alignItems: 'center' }}>
            <ActivityIndicator color={LIGHT.gold} />
          </View>
        ) : profiles.length === 0 ? (
          <Text style={[styles.empty, { padding: 22 }]}>No signups yet — share the link above.</Text>
        ) : (
          <View>
            {profiles.map((p, i) => (
              <View key={p.id} style={[
                styles.tableRow, i < profiles.length - 1 && styles.tableRowBorder,
              ]}>
                <View style={{ flex: 2, minWidth: 0 }}>
                  <Text style={styles.tableTitle}>{p.full_name || '(no name)'}</Text>
                  <Text style={styles.tableMeta}>{p.email}</Text>
                </View>
                <Pill
                  label={p.role.toUpperCase()}
                  tone={p.role === 'admin' ? 'warn' : p.role === 'coach' || p.role === 'head_coach' ? 'info' : 'go'}
                />
                <Text style={styles.tableSub}>
                  {new Date(p.created_at).toLocaleDateString()}
                </Text>
              </View>
            ))}
          </View>
        )}
      </SectionCard>

      {/* PLAYERS */}
      <SectionCard
        title="Players"
        eyebrow={`${players.length} on roster · click to edit`}
        bodyPadding={false}
      >
        <View style={styles.playerFilterBar}>
          <View style={styles.filterChipRow}>
            <Pressable
              onPress={() => setPlayerTeamFilter('all')}
              style={({ hovered }: any) => [
                styles.chip,
                hovered && playerTeamFilter !== 'all' && styles.chipHover,
                playerTeamFilter === 'all' && styles.chipActive,
              ]}
            >
              <Text style={[styles.chipText, playerTeamFilter === 'all' && styles.chipTextActive]}>
                All teams
              </Text>
              <View style={[styles.chipCount, playerTeamFilter === 'all' && styles.chipCountActive]}>
                <Text style={[styles.chipCountText, playerTeamFilter === 'all' && styles.chipCountTextActive]}>
                  {players.length}
                </Text>
              </View>
            </Pressable>
            {teams.map(t => {
              const count = players.filter(p => p.team_id === t.id).length;
              const active = playerTeamFilter === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setPlayerTeamFilter(t.id)}
                  style={({ hovered }: any) => [
                    styles.chip,
                    hovered && !active && styles.chipHover,
                    active && styles.chipActive,
                  ]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{t.name}</Text>
                  <View style={[styles.chipCount, active && styles.chipCountActive]}>
                    <Text style={[styles.chipCountText, active && styles.chipCountTextActive]}>{count}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.searchWrap}>
            <Ionicons name="search" size={13} color={LIGHT.inkMuted} />
            <TextInput
              value={playerSearch}
              onChangeText={setPlayerSearch}
              placeholder="Search players, parents, jersey…"
              placeholderTextColor={LIGHT.inkDim}
              style={styles.searchInput}
            />
          </View>
        </View>

        {loading ? (
          <View style={{ padding: 32, alignItems: 'center' }}>
            <ActivityIndicator color={LIGHT.gold} />
          </View>
        ) : filteredPlayers.length === 0 ? (
          <Text style={[styles.empty, { padding: 22 }]}>
            {players.length === 0 ? 'No players added yet.' : 'No players match this filter.'}
          </Text>
        ) : (
          <View>
            {filteredPlayers.map((p, i) => (
              <Pressable
                key={p.id}
                onPress={() => router.push(`/player/${p.id}`)}
                style={({ hovered }: any) => [
                  styles.tableRow,
                  i < filteredPlayers.length - 1 && styles.tableRowBorder,
                  hovered && styles.tableRowHover,
                ]}
              >
                <View style={styles.playerAvatar}>
                  {p.photo_url ? (
                    <Image source={{ uri: p.photo_url }} style={styles.playerAvatarImg} />
                  ) : (
                    <Ionicons name="person" size={16} color={LIGHT.goldDeep} />
                  )}
                </View>
                <View style={{ flex: 2, minWidth: 0 }}>
                  <Text style={styles.tableTitle}>
                    {p.full_name}{p.jersey_number ? ` · #${p.jersey_number}` : ''}
                  </Text>
                  <Text style={styles.tableMeta}>
                    {p.teams?.name ?? '—'} · {p.position ?? 'Player'}
                  </Text>
                </View>
                <Text style={styles.tableSub}>
                  Parent: {p.profiles?.full_name ?? p.profiles?.email ?? '—'}
                </Text>
                <Ionicons name="chevron-forward" size={14} color={LIGHT.inkDim} />
              </Pressable>
            ))}
          </View>
        )}
      </SectionCard>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'stretch' },

  label: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkSoft, marginBottom: 6 },
  input: {
    backgroundColor: LIGHT.paperWarm,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11,
    fontFamily: WEB_FONTS.body, fontSize: 14, color: LIGHT.ink, height: 42,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },

  sectionMini: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.8,
    color: LIGHT.inkMuted, textTransform: 'uppercase', marginBottom: 8,
  },
  helper: { fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.inkMuted, lineHeight: 19 },
  empty: { fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.inkMuted },
  error: { fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.coralFg, marginTop: 10 },

  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: LIGHT.ink, paddingHorizontal: 14, height: 42, borderRadius: 10,
  },
  primaryBtnHover: { backgroundColor: '#1a2d48' },
  primaryBtnText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: '#fff' },

  linkBox: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairlineSoft,
    borderRadius: 12, padding: 14, marginTop: 14,
  },
  linkLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 11, color: LIGHT.inkMuted,
    letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 4,
  },
  linkUrl: { fontFamily: WEB_FONTS.body, fontSize: 14, color: LIGHT.ink },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: LIGHT.paper, borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 8,
  },
  copyBtnHover: { borderColor: LIGHT.ink },
  copyText: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.ink },

  playerFilterBar: {
    paddingHorizontal: 22, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: LIGHT.hairlineSoft,
    gap: 10,
  },
  filterChipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999,
    backgroundColor: LIGHT.paper,
    borderWidth: 1, borderColor: LIGHT.hairline,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  chipHover: { borderColor: LIGHT.goldDeep, backgroundColor: LIGHT.creamSoft },
  chipActive: { backgroundColor: LIGHT.ink, borderColor: LIGHT.ink },
  chipText: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.ink },
  chipTextActive: { color: '#fff' },
  chipCount: {
    backgroundColor: LIGHT.creamSoft, paddingHorizontal: 7, paddingVertical: 1,
    borderRadius: 999, minWidth: 22, alignItems: 'center',
  },
  chipCountActive: { backgroundColor: 'rgba(255,255,255,0.12)' },
  chipCountText: { fontFamily: WEB_FONTS.bold, fontSize: 10, color: LIGHT.inkSoft },
  chipCountTextActive: { color: '#fff' },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: LIGHT.paperWarm,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 10, paddingHorizontal: 12,
    height: 36,
  },
  searchInput: {
    flex: 1,
    fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.ink,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },

  tableRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 22, paddingVertical: 14,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  tableRowHover: { backgroundColor: LIGHT.creamSoft },
  tableRowBorder: { borderBottomWidth: 1, borderBottomColor: LIGHT.hairlineSoft },
  tableTitle: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },
  tableMeta:  { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 2 },
  tableSub:   { fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted, minWidth: 120, textAlign: 'right' },

  playerAvatar: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  playerAvatarImg: { width: 32, height: 32 },

  listRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: LIGHT.creamSoft, borderRadius: 10,
  },
  listIcon: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: LIGHT.goldBg,
    alignItems: 'center', justifyContent: 'center',
  },
  listTitle: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink, flex: 1 },
  listSub: { fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted },
});
