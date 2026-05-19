import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, Pressable, Image, TextInput, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';
import { PageHeader } from './PageHeader';
import { Player } from '@/types';

type SortKey = 'jersey' | 'name' | 'points' | 'goals';

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function tierFor(points: number) {
  if (points >= 200) return { label: 'GOLD',     color: LIGHT.goldFg };
  if (points >= 150) return { label: 'SILVER',   color: LIGHT.inkSoft };
  if (points >= 80)  return { label: 'BRONZE',   color: LIGHT.coralFg };
  return                   { label: 'ROOKIE',   color: LIGHT.inkMuted };
}

function PlayerCard({ player, canView, onPress }: {
  player: Player; canView: boolean; onPress: () => void;
}) {
  const tier = tierFor(player.points);

  return (
    <Pressable
      onPress={canView ? onPress : undefined}
      style={({ hovered }: any) => [
        cardStyles.card,
        canView && hovered && cardStyles.cardHover,
        !canView && cardStyles.cardLocked,
      ]}
    >
      <View style={cardStyles.topRow}>
        <View style={cardStyles.tier}>
          <View style={[cardStyles.tierDot, { backgroundColor: tier.color }]} />
          <Text style={[cardStyles.tierText, { color: tier.color }]}>{tier.label}</Text>
        </View>
        <Text style={cardStyles.jersey}>#{player.jerseyNumber}</Text>
      </View>

      <View style={cardStyles.photoWrap}>
        {player.photo && canView ? (
          <Image source={{ uri: player.photo }} style={cardStyles.photoImg} />
        ) : (
          <View style={cardStyles.photoFallback}>
            {canView ? (
              <Text style={cardStyles.photoInitials}>{getInitials(player.name)}</Text>
            ) : (
              <Ionicons name="lock-closed" size={24} color={LIGHT.inkDim} />
            )}
          </View>
        )}
      </View>

      <Text style={cardStyles.name} numberOfLines={1}>
        {canView ? player.name : '••• ••••'}
      </Text>
      <Text style={cardStyles.position}>{player.position ?? 'Midfielder'}</Text>

      {canView ? (
        <View style={cardStyles.statsRow}>
          <View style={cardStyles.statBlock}>
            <Text style={cardStyles.statValue}>{player.stats.goals}</Text>
            <Text style={cardStyles.statLabel}>GOALS</Text>
          </View>
          <View style={cardStyles.statDivider} />
          <View style={cardStyles.statBlock}>
            <Text style={cardStyles.statValue}>{player.stats.assists}</Text>
            <Text style={cardStyles.statLabel}>ASSISTS</Text>
          </View>
          <View style={cardStyles.statDivider} />
          <View style={cardStyles.statBlock}>
            <Text style={cardStyles.statValue}>{player.points}</Text>
            <Text style={cardStyles.statLabel}>POINTS</Text>
          </View>
        </View>
      ) : (
        <View style={cardStyles.lockedNote}>
          <Ionicons name="shield-checkmark-outline" size={12} color={LIGHT.inkMuted} />
          <Text style={cardStyles.lockedText}>Profile private</Text>
        </View>
      )}

      {canView ? (
        <View style={cardStyles.badgeRow}>
          {player.badges.slice(0, 4).map(b => (
            <View key={b.id} style={cardStyles.badge}>
              <Text style={cardStyles.badgeIcon}>{b.icon}</Text>
            </View>
          ))}
          {player.badges.length > 4 ? (
            <View style={cardStyles.badgeMore}>
              <Text style={cardStyles.badgeMoreText}>+{player.badges.length - 4}</Text>
            </View>
          ) : null}
          {player.badges.length === 0 ? (
            <Text style={cardStyles.noBadge}>No badges yet</Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

function SortChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: any) => [
        sortStyles.chip,
        hovered && !active && sortStyles.chipHover,
        active && sortStyles.chipActive,
      ]}
    >
      <Text style={[sortStyles.label, active && sortStyles.labelActive]}>{label}</Text>
    </Pressable>
  );
}

export function WebRoster() {
  const { players, currentUser, team } = useApp();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('jersey');

  const role = currentUser?.role;
  const canViewPlayer = (p: Player) =>
    role === 'admin' || role === 'coach' || role === 'head_coach' ||
    p.parentId === currentUser?.id;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return players
      .filter(p => !q || p.name.toLowerCase().includes(q) || String(p.jerseyNumber) === q)
      .sort((a, b) => {
        switch (sort) {
          case 'name':   return a.name.localeCompare(b.name);
          case 'points': return b.points - a.points;
          case 'goals':  return b.stats.goals - a.stats.goals;
          case 'jersey':
          default:       return a.jerseyNumber - b.jerseyNumber;
        }
      });
  }, [players, query, sort]);

  return (
    <View>
      <PageHeader
        eyebrow="Squad"
        title="Team Roster"
        subtitle={`${players.length} players on the ${team.name} roster. Click any card to view a player profile.`}
        right={
          <View style={headerStyles.searchWrap}>
            <Ionicons name="search" size={14} color={LIGHT.inkMuted} />
            <TextInput
              placeholder="Search by name or jersey #"
              placeholderTextColor={LIGHT.inkDim}
              value={query}
              onChangeText={setQuery}
              style={headerStyles.searchInput}
            />
          </View>
        }
      />

      <View style={sortStyles.row}>
        <Text style={sortStyles.label0}>SORT BY</Text>
        <SortChip label="Jersey #"  active={sort === 'jersey'} onPress={() => setSort('jersey')} />
        <SortChip label="Name"      active={sort === 'name'}   onPress={() => setSort('name')} />
        <SortChip label="Points"    active={sort === 'points'} onPress={() => setSort('points')} />
        <SortChip label="Goals"     active={sort === 'goals'}  onPress={() => setSort('goals')} />
      </View>

      {filtered.length === 0 ? (
        <View style={emptyStyles.wrap}>
          <Ionicons name="people-outline" size={26} color={LIGHT.inkDim} />
          <Text style={emptyStyles.title}>
            {players.length === 0 ? 'No players on the roster yet' : 'No players match your search'}
          </Text>
          <Text style={emptyStyles.body}>
            {players.length === 0
              ? (role === 'admin'
                  ? 'Share the signup link from the Admin panel — parents create their account and add their child.'
                  : 'Players will show up here as parents sign up.')
              : 'Try a different name or jersey number.'}
          </Text>
        </View>
      ) : (
        <View style={gridStyles.grid}>
          {filtered.map(p => (
            <PlayerCard
              key={p.id}
              player={p}
              canView={canViewPlayer(p)}
              onPress={() => router.push(`/player/${p.id}`)}
            />
          ))}
        </View>
      )}

      {role === 'parent' ? (
        <View style={noteStyles.note}>
          <Ionicons name="shield-checkmark" size={14} color={LIGHT.goldDeep} />
          <Text style={noteStyles.text}>
            Player profiles are private. You can view your own child's full profile —
            other players show name & badges only.
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const headerStyles = StyleSheet.create({
  searchWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: LIGHT.paper,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 0,
    minWidth: 260,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.ink,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
});

const sortStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 20, flexWrap: 'wrap' },
  label0: {
    fontFamily: WEB_FONTS.bold, fontSize: 10, letterSpacing: 1.6,
    color: LIGHT.inkMuted, marginRight: 4,
  },
  chip: {
    backgroundColor: LIGHT.paper,
    borderWidth: 1, borderColor: LIGHT.hairline,
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 999,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  chipHover: { borderColor: LIGHT.goldDeep, backgroundColor: LIGHT.creamSoft },
  chipActive: { backgroundColor: LIGHT.ink, borderColor: LIGHT.ink },
  label: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.ink },
  labelActive: { color: '#fff' },
});

const gridStyles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
  },
});

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: LIGHT.paper,
    borderRadius: 18,
    borderWidth: 1, borderColor: LIGHT.hairline,
    padding: 18,
    width: 224,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '180ms' } as any) : null),
  },
  cardHover: {
    transform: [{ translateY: -3 } as any],
    borderColor: LIGHT.goldDeep,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 14px 26px -18px rgba(13,27,46,0.22)' } as any) : null),
  },
  cardLocked: { opacity: 0.65 },

  topRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 14,
  },
  tier: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  tierDot: { width: 6, height: 6, borderRadius: 3 },
  tierText: { fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.6, textTransform: 'uppercase' },
  jersey: { fontFamily: WEB_FONTS.heading, fontSize: 14, color: LIGHT.inkMuted, letterSpacing: -0.2 },

  photoWrap: {
    width: 96, height: 96, borderRadius: 48,
    alignSelf: 'center', marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1.5, borderColor: LIGHT.gold,
    backgroundColor: 'rgba(212,168,83,0.10)',
  },
  photoImg: { width: 96, height: 96 },
  photoFallback: {
    width: 96, height: 96,
    alignItems: 'center', justifyContent: 'center',
  },
  photoInitials: { fontFamily: WEB_FONTS.heading, fontSize: 26, color: LIGHT.goldDeep, letterSpacing: -0.5 },

  name: {
    fontFamily: WEB_FONTS.heading, fontSize: 15,
    color: LIGHT.ink, letterSpacing: -0.2, textAlign: 'center',
  },
  position: {
    fontFamily: WEB_FONTS.body, fontSize: 11,
    color: LIGHT.inkMuted, textAlign: 'center', marginTop: 2,
    letterSpacing: 0,
  },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: LIGHT.creamSoft,
    borderRadius: 10, padding: 10, marginTop: 14,
    alignItems: 'center',
  },
  statBlock: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: WEB_FONTS.heading, fontSize: 15, color: LIGHT.ink, lineHeight: 18, letterSpacing: -0.2 },
  statLabel: { fontFamily: WEB_FONTS.subheading, fontSize: 9, letterSpacing: 0.5, color: LIGHT.inkMuted, marginTop: 4, textTransform: 'uppercase' },
  statDivider: { width: 1, height: 24, backgroundColor: LIGHT.hairline },

  lockedNote: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, marginTop: 14, paddingVertical: 10,
    backgroundColor: LIGHT.creamSoft, borderRadius: 10,
  },
  lockedText: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted },

  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 12, flexWrap: 'wrap' },
  badge: {
    width: 26, height: 26, borderRadius: 8,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairlineSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  badgeIcon: { fontSize: 13 },
  badgeMore: {
    paddingHorizontal: 6, height: 26, borderRadius: 8,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairlineSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  badgeMoreText: { fontFamily: WEB_FONTS.bold, fontSize: 10, color: LIGHT.inkMuted },
  noBadge: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkDim },
});

const emptyStyles = StyleSheet.create({
  wrap: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 56, paddingHorizontal: 24, gap: 6,
    backgroundColor: LIGHT.paper,
    borderRadius: 18, borderWidth: 1, borderColor: LIGHT.hairline,
  },
  title: { fontFamily: WEB_FONTS.heading, fontSize: 16, color: LIGHT.ink, marginTop: 8 },
  body: {
    fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.inkMuted,
    textAlign: 'center', maxWidth: 420, lineHeight: 19,
  },
});

const noteStyles = StyleSheet.create({
  note: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    marginTop: 24, padding: 14,
    backgroundColor: 'rgba(212,168,83,0.08)',
    borderRadius: 12,
    borderWidth: 1, borderColor: 'rgba(212,168,83,0.25)',
  },
  text: { flex: 1, fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.inkSoft, lineHeight: 18 },
});
