import React from 'react';
import {
  View, Text, StyleSheet, Pressable, Image, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';
import { PageHeader } from './PageHeader';
import { StatCard } from './StatCard';
import { SectionCard } from './SectionCard';
import { Pill } from './Pill';
import { Event, Player } from '@/types';

const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const DAYS   = ['SUN','MON','TUE','WED','THU','FRI','SAT'];

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function EventRow({ event, onPress }: { event: Event; onPress: () => void }) {
  const d = new Date(event.date);
  const isGame = event.type === 'game';
  const goingCount = Object.values(event.rsvps).filter(v => v === 'going').length;
  const total = Object.keys(event.rsvps).length;

  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: any) => [eventStyles.row, hovered && eventStyles.rowHover]}
    >
      <View style={eventStyles.dateBlock}>
        <Text style={eventStyles.dateMonth}>{MONTHS[d.getMonth()]}</Text>
        <Text style={eventStyles.dateDay}>{d.getDate()}</Text>
        <Text style={eventStyles.dateWeek}>{DAYS[d.getDay()]}</Text>
      </View>

      <View style={eventStyles.divider} />

      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Pill
            label={isGame ? 'GAME' : 'PRACTICE'}
            tone={isGame ? 'warn' : 'info'}
          />
          <Text style={eventStyles.time}>{event.time}</Text>
        </View>
        <Text style={eventStyles.title}>
          {isGame && event.opponent ? `vs ${event.opponent}` : event.title}
        </Text>
        <View style={eventStyles.metaRow}>
          <Ionicons name="location-outline" size={12} color={LIGHT.inkMuted} />
          <Text style={eventStyles.meta}>{event.location}</Text>
        </View>
      </View>

      <View style={eventStyles.attendance}>
        <Text style={eventStyles.attendanceNum}>{goingCount}<Text style={eventStyles.attendanceDenom}>/{total}</Text></Text>
        <Text style={eventStyles.attendanceLabel}>GOING</Text>
      </View>

      <Ionicons name="chevron-forward" size={16} color={LIGHT.inkDim} />
    </Pressable>
  );
}

function PerformerRow({ player, rank, onPress }: { player: Player; rank: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: any) => [
        performerStyles.row,
        hovered && performerStyles.rowHover,
      ]}
    >
      <Text style={performerStyles.rank}>{String(rank).padStart(2, '0')}</Text>

      <View style={performerStyles.avatarWrap}>
        {player.photo ? (
          <Image source={{ uri: player.photo }} style={performerStyles.avatarImg} />
        ) : (
          <Text style={performerStyles.avatarInitials}>{getInitials(player.name)}</Text>
        )}
      </View>

      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={performerStyles.name}>{player.name}</Text>
        <View style={performerStyles.statsRow}>
          <Text style={performerStyles.stat}>
            <Text style={performerStyles.statNum}>{player.stats.goals}</Text> G
          </Text>
          <View style={performerStyles.statDivider} />
          <Text style={performerStyles.stat}>
            <Text style={performerStyles.statNum}>{player.stats.assists}</Text> A
          </Text>
          <View style={performerStyles.statDivider} />
          <Text style={performerStyles.stat}>
            <Text style={performerStyles.statNum}>{player.badges.length}</Text> B
          </Text>
        </View>
      </View>

      <View style={performerStyles.pointsWrap}>
        <Text style={performerStyles.points}>{player.points}</Text>
        <Text style={performerStyles.pointsLabel}>PTS</Text>
      </View>
    </Pressable>
  );
}

function ActivityRow({ icon, text, time, color, isLast }: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  text: string;
  time: string;
  color: string;
  isLast?: boolean;
}) {
  return (
    <View style={[activityStyles.row, !isLast && activityStyles.rowBorder]}>
      <View style={[activityStyles.iconWell, { backgroundColor: `${color}22`, borderColor: `${color}55` }]}>
        <Ionicons name={icon} size={14} color={color} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={activityStyles.text}>{text}</Text>
        <Text style={activityStyles.time}>{time}</Text>
      </View>
    </View>
  );
}

export function WebHomeDashboard() {
  const { currentUser, events, players, messages, team, feedItems } = useApp();
  const router = useRouter();

  const player = currentUser?.playerId
    ? players.find(p => p.id === currentUser.playerId)
    : null;

  const totalGoals    = players.reduce((a, p) => a + p.stats.goals, 0);
  const totalBadges   = players.reduce((a, p) => a + p.badges.length, 0);
  const goingThisWeek = events.reduce(
    (a, e) => a + Object.values(e.rsvps).filter(v => v === 'going').length,
    0,
  );

  const topPerformers = [...players]
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);

  const upcoming = events.slice(0, 4);
  const firstName = (currentUser?.name ?? '').split(' ')[0] ?? 'Member';

  return (
    <View>
      <PageHeader
        eyebrow={`${team.name} · Member Portal`}
        title="Dashboard"
        subtitle={`Welcome back, ${firstName}. Here's what's happening with the club this week.`}
        right={
          <View style={headerStyles.btnRow}>
            <Pressable
              onPress={() => router.push('/(tabs)/schedule')}
              style={({ hovered }: any) => [headerStyles.btnGhost, hovered && headerStyles.btnGhostHover]}
            >
              <Ionicons name="calendar-outline" size={14} color={LIGHT.ink} />
              <Text style={headerStyles.btnGhostText}>View Schedule</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/chat')}
              style={({ hovered }: any) => [headerStyles.btnPrimary, hovered && headerStyles.btnPrimaryHover]}
            >
              <Ionicons name="chatbubble-outline" size={14} color="#fff" />
              <Text style={headerStyles.btnPrimaryText}>Open Team Chat</Text>
            </Pressable>
          </View>
        }
      />

      {/* STAT GRID */}
      <View style={styles.statGrid}>
        <StatCard
          tone="blue"
          icon="people"
          label="Roster"
          value={players.length}
          caption="Active players"
          delta={{ value: '+2 this month', direction: 'up' }}
        />
        <StatCard
          tone="gold"
          icon="calendar"
          label="Upcoming"
          value={events.length}
          caption="Events this week"
          delta={{ value: '1 game · 2 practice', direction: 'flat' }}
        />
        <StatCard
          tone="emerald"
          icon="football"
          label="Goals"
          value={totalGoals}
          caption="Scored this season"
          delta={{ value: '+5 vs last month', direction: 'up' }}
        />
        <StatCard
          tone="coral"
          icon="trophy"
          label="Badges"
          value={totalBadges}
          caption="Awarded to players"
          delta={{ value: 'No change', direction: 'flat' }}
        />
      </View>

      {/* TWO-COLUMN BODY */}
      <View style={styles.twoCol}>
        {/* THIS WEEK */}
        <View style={styles.colMain}>
          <SectionCard
            title="This Week"
            eyebrow="Schedule"
            actionLabel="View all"
            onAction={() => router.push('/(tabs)/schedule')}
            bodyPadding={false}
          >
            <View style={{ paddingHorizontal: 6, paddingVertical: 6 }}>
              {upcoming.map((e) => (
                <EventRow
                  key={e.id}
                  event={e}
                  onPress={() => router.push(`/event/${e.id}`)}
                />
              ))}
            </View>
          </SectionCard>

          {/* RECENT ACTIVITY */}
          <SectionCard
            title="Recent Activity"
            eyebrow="Club"
            style={{ marginTop: 24 }}
          >
            <ActivityRow
              icon="trophy"
              color={LIGHT.goldFg}
              text='Liam Chen earned "Hat Trick Hero" badge'
              time="2 days ago"
            />
            <ActivityRow
              icon="calendar"
              color={LIGHT.blueFg}
              text="U10 Elite vs North Toronto FC added for Apr 26"
              time="3 days ago"
            />
            <ActivityRow
              icon="medal"
              color={LIGHT.emeraldFg}
              text="Emma Rodriguez reached Silver tier"
              time="5 days ago"
            />
            <ActivityRow
              icon="newspaper"
              color={LIGHT.plumFg}
              text='New article "Mental Prep Before Game Day" published'
              time="9 days ago"
              isLast
            />
          </SectionCard>
        </View>

        {/* SIDE COLUMN */}
        <View style={styles.colSide}>
          {/* PLAYER MINI CARD — only if user is a parent with a player */}
          {player ? (
            <View style={playerCardStyles.card}>
              <View style={playerCardStyles.topStripe} />
              <View style={playerCardStyles.body}>
                <Text style={playerCardStyles.eyebrow}>MY PLAYER</Text>
                <View style={playerCardStyles.row}>
                  <View style={playerCardStyles.photoWrap}>
                    {player.photo ? (
                      <Image source={{ uri: player.photo }} style={playerCardStyles.photoImg} />
                    ) : (
                      <Text style={playerCardStyles.photoInitials}>{getInitials(player.name)}</Text>
                    )}
                    <View style={playerCardStyles.jersey}>
                      <Text style={playerCardStyles.jerseyText}>#{player.jerseyNumber}</Text>
                    </View>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={playerCardStyles.name}>{player.name}</Text>
                    <Text style={playerCardStyles.team}>{team.name}</Text>
                  </View>
                </View>

                <View style={playerCardStyles.statsRow}>
                  <View style={playerCardStyles.statBlock}>
                    <Text style={playerCardStyles.statValue}>{player.stats.goals}</Text>
                    <Text style={playerCardStyles.statLabel}>GOALS</Text>
                  </View>
                  <View style={playerCardStyles.statBlock}>
                    <Text style={playerCardStyles.statValue}>{player.stats.assists}</Text>
                    <Text style={playerCardStyles.statLabel}>ASSISTS</Text>
                  </View>
                  <View style={playerCardStyles.statBlock}>
                    <Text style={playerCardStyles.statValue}>{player.points}</Text>
                    <Text style={playerCardStyles.statLabel}>POINTS</Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => router.push(`/player/${player.id}`)}
                  style={({ hovered }: any) => [
                    playerCardStyles.viewBtn,
                    hovered && playerCardStyles.viewBtnHover,
                  ]}
                >
                  <Text style={playerCardStyles.viewBtnText}>View Full Profile</Text>
                  <Ionicons name="arrow-forward" size={14} color={LIGHT.gold} />
                </Pressable>
              </View>
            </View>
          ) : null}

          {/* LEADERBOARD */}
          <SectionCard
            title="Top Performers"
            eyebrow="Season"
            actionLabel="Full roster"
            onAction={() => router.push('/(tabs)/roster')}
            bodyPadding={false}
            style={player ? { marginTop: 24 } : undefined}
          >
            <View style={{ paddingHorizontal: 6, paddingVertical: 6 }}>
              {topPerformers.map((p, i) => (
                <PerformerRow
                  key={p.id}
                  player={p}
                  rank={i + 1}
                  onPress={() => router.push(`/player/${p.id}`)}
                />
              ))}
            </View>
          </SectionCard>
        </View>
      </View>

      {/* CLUB INSIGHTS — magazine row */}
      <View style={{ marginTop: 24 }}>
        <SectionCard
          title="Club Insights"
          eyebrow="From the coaches"
          actionLabel="All articles"
          onAction={() => {}}
        >
          <View style={insightStyles.grid}>
            {feedItems.map((item) => (
              <Pressable
                key={item.id}
                style={({ hovered }: any) => [insightStyles.card, hovered && insightStyles.cardHover]}
              >
                <View style={insightStyles.imageWrap}>
                  <Image source={{ uri: item.coverImage }} style={insightStyles.image} />
                </View>
                <View style={insightStyles.cardBody}>
                  <Text style={insightStyles.meta}>{item.readTime} MIN READ</Text>
                  <Text style={insightStyles.title}>{item.title}</Text>
                  <Text style={insightStyles.excerpt} numberOfLines={2}>{item.excerpt}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </SectionCard>
      </View>
    </View>
  );
}

// ── Top-level grid styles ────────────────────────────────────
const styles = StyleSheet.create({
  statGrid: {
    flexDirection: 'row',
    gap: 18,
    marginBottom: 26,
    flexWrap: 'wrap',
  },
  twoCol: {
    flexDirection: 'row',
    gap: 24,
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  colMain: { flex: 1, minWidth: 480 },
  colSide: { width: 360 },
});

// ── Header buttons ────────────────────────────────────────────
const headerStyles = StyleSheet.create({
  btnRow: { flexDirection: 'row', gap: 8 },
  btnGhost: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: LIGHT.paper,
    borderWidth: 1,
    borderColor: LIGHT.hairline,
    paddingHorizontal: 12, paddingVertical: 9,
    borderRadius: 8,
  },
  btnGhostHover: { borderColor: LIGHT.goldDeep, backgroundColor: LIGHT.creamSoft },
  btnGhostText: {
    fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink,
  },
  btnPrimary: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: LIGHT.ink,
    paddingHorizontal: 12, paddingVertical: 9,
    borderRadius: 8,
  },
  btnPrimaryHover: { backgroundColor: '#1a2d48' },
  btnPrimaryText: {
    fontFamily: WEB_FONTS.subheading, fontSize: 13, color: '#fff',
  },
});

// ── Event row ────────────────────────────────────────────────
const eventStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingHorizontal: 16, paddingVertical: 14,
    borderRadius: 12,
    ...(Platform.OS === 'web'
      ? ({ transitionDuration: '140ms' } as any) : null),
  },
  rowHover: { backgroundColor: LIGHT.creamSoft },

  dateBlock: {
    width: 56,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1,
    borderColor: LIGHT.hairlineSoft,
  },
  dateMonth: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10,
    letterSpacing: 0.6, color: LIGHT.goldDeep, textTransform: 'uppercase',
  },
  dateDay: {
    fontFamily: WEB_FONTS.heading, fontSize: 20, color: LIGHT.ink,
    lineHeight: 24, letterSpacing: -0.4,
  },
  dateWeek: {
    fontFamily: WEB_FONTS.body, fontSize: 9,
    letterSpacing: 0.5, color: LIGHT.inkMuted, marginTop: 1, textTransform: 'uppercase',
  },

  divider: { width: 1, alignSelf: 'stretch', backgroundColor: LIGHT.hairlineSoft },

  time: {
    fontFamily: WEB_FONTS.subheading, fontSize: 12,
    color: LIGHT.inkMuted, letterSpacing: 0,
  },
  title: {
    fontFamily: WEB_FONTS.heading, fontSize: 14,
    color: LIGHT.ink, letterSpacing: -0.1, marginBottom: 3,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: {
    fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted,
  },

  attendance: { alignItems: 'flex-end', minWidth: 64 },
  attendanceNum: {
    fontFamily: WEB_FONTS.heading, fontSize: 17, color: LIGHT.ink, lineHeight: 20, letterSpacing: -0.3,
  },
  attendanceDenom: {
    fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.inkDim,
  },
  attendanceLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 9,
    letterSpacing: 0.5, color: LIGHT.inkMuted, marginTop: 2, textTransform: 'uppercase',
  },
});

// ── Performer row ────────────────────────────────────────────
const performerStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 12,
    ...(Platform.OS === 'web'
      ? ({ transitionDuration: '140ms' } as any) : null),
  },
  rowHover: { backgroundColor: LIGHT.creamSoft },

  rank: {
    fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkDim,
    letterSpacing: 0.3, width: 22,
  },

  avatarWrap: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: 'rgba(212,168,83,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212,168,83,0.30)',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: 36, height: 36 },
  avatarInitials: {
    fontFamily: WEB_FONTS.heading, fontSize: 12,
    color: LIGHT.goldDeep, letterSpacing: -0.2,
  },

  name: {
    fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 3 },
  stat: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted },
  statNum: { fontFamily: WEB_FONTS.bold, color: LIGHT.ink },
  statDivider: { width: 3, height: 3, borderRadius: 2, backgroundColor: LIGHT.inkDim },

  pointsWrap: { alignItems: 'flex-end' },
  points: {
    fontFamily: WEB_FONTS.heading, fontSize: 17, color: LIGHT.goldDeep,
    lineHeight: 20, letterSpacing: -0.3,
  },
  pointsLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 9,
    letterSpacing: 0.5, color: LIGHT.inkMuted, marginTop: 2, textTransform: 'uppercase',
  },
});

// ── Activity row ─────────────────────────────────────────────
const activityStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
  },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: LIGHT.hairlineSoft },
  iconWell: {
    width: 34, height: 34, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },
  text: { fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.ink, lineHeight: 18 },
  time: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 2 },
});

// ── Player mini card ─────────────────────────────────────────
const playerCardStyles = StyleSheet.create({
  card: {
    backgroundColor: LIGHT.ink,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(212,168,83,0.45)',
  },
  topStripe: { height: 4, backgroundColor: LIGHT.gold },
  body: { padding: 22 },
  eyebrow: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.6,
    color: LIGHT.gold, marginBottom: 12, textTransform: 'uppercase',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  photoWrap: {
    width: 52, height: 52, borderRadius: 12,
    backgroundColor: 'rgba(212,168,83,0.18)',
    borderWidth: 1,
    borderColor: LIGHT.gold,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', position: 'relative',
  },
  photoImg: { width: 52, height: 52 },
  photoInitials: {
    fontFamily: WEB_FONTS.heading, fontSize: 18, color: LIGHT.gold, letterSpacing: -0.3,
  },
  jersey: {
    position: 'absolute', bottom: -4, right: -6,
    backgroundColor: LIGHT.gold,
    paddingHorizontal: 5, paddingVertical: 1,
    borderRadius: 6,
  },
  jerseyText: { fontFamily: WEB_FONTS.bold, fontSize: 10, color: LIGHT.ink },
  name: {
    fontFamily: WEB_FONTS.heading, fontSize: 17, color: '#fff', letterSpacing: -0.2,
  },
  team: {
    fontFamily: WEB_FONTS.body, fontSize: 12,
    color: 'rgba(255,255,255,0.55)', marginTop: 2,
  },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 16,
  },
  statBlock: { flex: 1, alignItems: 'center' },
  statValue: {
    fontFamily: WEB_FONTS.heading, fontSize: 18, color: '#fff', lineHeight: 22, letterSpacing: -0.4,
  },
  statLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 9,
    letterSpacing: 0.5, color: 'rgba(255,255,255,0.45)', marginTop: 4, textTransform: 'uppercase',
  },

  viewBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 10, borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(212,168,83,0.40)',
  },
  viewBtnHover: { backgroundColor: 'rgba(212,168,83,0.08)' },
  viewBtnText: {
    fontFamily: WEB_FONTS.subheading, fontSize: 13,
    color: LIGHT.gold, letterSpacing: 0,
  },
});

// ── Insights / feed ──────────────────────────────────────────
const insightStyles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: 18,
    flexWrap: 'wrap',
  },
  card: {
    flex: 1, minWidth: 220,
    borderRadius: 14, overflow: 'hidden',
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairlineSoft,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '180ms' } as any) : null),
  },
  cardHover: {
    transform: [{ translateY: -3 } as any],
    borderColor: LIGHT.goldDeep,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 14px 24px -18px rgba(13,27,46,0.20)' } as any) : null),
  },
  imageWrap: { height: 140, overflow: 'hidden' },
  image: { width: '100%', height: 140 },
  cardBody: { padding: 16 },
  meta: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10,
    letterSpacing: 0.6, color: LIGHT.goldDeep, marginBottom: 6, textTransform: 'uppercase',
  },
  title: {
    fontFamily: WEB_FONTS.heading, fontSize: 15,
    color: LIGHT.ink, letterSpacing: -0.2, lineHeight: 20, marginBottom: 5,
  },
  excerpt: {
    fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted, lineHeight: 17,
  },
});
