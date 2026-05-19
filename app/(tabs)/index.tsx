import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Image, FlatList, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS } from '@/constants/theme';
import { Event, FeedItem } from '@/types';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { useIsWebDesktop } from '@/hooks/useIsWebDesktop';
import { WebShell } from '@/components/web/WebShell';
import { WebHomeDashboard } from '@/components/web/WebHomeDashboard';

const { width } = Dimensions.get('window');

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function formatEventDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function ScheduleCard({ event }: { event: Event }) {
  const router = useRouter();
  const isGame = event.type === 'game';
  return (
    <TouchableOpacity onPress={() => router.push(`/event/${event.id}`)} activeOpacity={0.85}>
      <View style={[styles.scheduleCard, isGame && styles.scheduleCardGame]}>
        <View style={[styles.scheduleTypeBadge, { backgroundColor: isGame ? COLORS.gold : COLORS.practice }]}>
          <Text style={styles.scheduleTypeText}>{isGame ? 'GAME' : 'PRACTICE'}</Text>
        </View>
        <Text style={styles.scheduleDate}>{formatEventDate(event.date)}</Text>
        <Text style={styles.scheduleTime}>{event.time}</Text>
        <View style={styles.scheduleLocationRow}>
          <Ionicons name="location-sharp" size={11} color={COLORS.textMuted} />
          <Text style={styles.scheduleLocation} numberOfLines={1}>{event.location}</Text>
        </View>
        {isGame && event.opponent && (
          <Text style={styles.scheduleOpponent}>vs {event.opponent}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

function FeedCard({ item }: { item: FeedItem }) {
  return (
    <View style={styles.feedCard}>
      <Image source={{ uri: item.coverImage }} style={styles.feedImage} resizeMode="cover" />
      <LinearGradient
        colors={['transparent', COLORS.navyCard]}
        style={styles.feedGradient}
      />
      <View style={styles.feedContent}>
        <View style={styles.feedMeta}>
          <Text style={styles.feedReadTime}>{item.readTime} MIN READ</Text>
        </View>
        <Text style={styles.feedTitle}>{item.title}</Text>
        <Text style={styles.feedExcerpt} numberOfLines={2}>{item.excerpt}</Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const { currentUser, events, feedItems, team, players } = useApp();
  const router = useRouter();
  const isWebDesktop = useIsWebDesktop();
  const player = currentUser
    ? (players.find(p => p.parentId === currentUser.id) ?? null)
    : null;
  const upcomingEvents = events.slice(0, 5);

  if (isWebDesktop) {
    return (
      <WebShell>
        <WebHomeDashboard />
      </WebShell>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={[COLORS.navyDeep, COLORS.navy]}
          style={styles.header}
        >
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.welcomeLabel}>WELCOME BACK</Text>
              <Text style={styles.welcomeName}>
                {player?.firstName ?? currentUser?.name?.split(' ')[0] ?? 'MEMBER'}
              </Text>
              <View style={styles.teamBadge}>
                <Ionicons name="shield" size={12} color={COLORS.gold} />
                <Text style={styles.teamBadgeText}>{team.name}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => player ? router.push(`/player/${player.id}`) : undefined}
            >
              {player?.photo
                ? <View style={styles.headerAvatarPhoto}><Image source={{ uri: player.photo }} style={styles.headerAvatarPhotoImg} /></View>
                : <PlayerAvatar size={52} jerseyNumber={player?.jerseyNumber} />
              }
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* This Week */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>THIS WEEK</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/schedule')}>
              <Text style={styles.sectionLink}>SEE ALL →</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={upcomingEvents}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <ScheduleCard event={item} />}
            contentContainerStyle={styles.horizontalList}
          />
        </View>

        {/* Player Profile Shortcut — Hero Card */}
        {player && (
          <View style={styles.section}>
            <TouchableOpacity
              onPress={() => router.push(`/player/${player.id}`)}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={[COLORS.navyCard, '#1a2d48']}
                style={styles.heroCard}
              >
                <View style={styles.heroCardGoldBorder} />
                <View style={styles.heroCardContent}>
                  {player.photo
                    ? <View style={styles.heroPhotoCircle}><Image source={{ uri: player.photo }} style={styles.heroPhotoImg} /></View>
                    : <PlayerAvatar size={60} jerseyNumber={player.jerseyNumber} />
                  }
                  <View style={styles.heroPlayerInfo}>
                    <Text style={styles.heroPlayerName}>{player.name.toUpperCase()}</Text>
                    <Text style={styles.heroPlayerTeam}>{team.name} · #{player.jerseyNumber}</Text>
                    <View style={styles.heroStatsRow}>
                      <View style={styles.heroStat}>
                        <Text style={styles.heroStatValue}>{player.stats.goals}</Text>
                        <Text style={styles.heroStatLabel}>Goals</Text>
                      </View>
                      <View style={styles.heroStatDivider} />
                      <View style={styles.heroStat}>
                        <Text style={styles.heroStatValue}>{player.stats.assists}</Text>
                        <Text style={styles.heroStatLabel}>Assists</Text>
                      </View>
                      <View style={styles.heroStatDivider} />
                      <View style={styles.heroStat}>
                        <Text style={styles.heroStatValue}>{player.badges.length}</Text>
                        <Text style={styles.heroStatLabel}>Badges</Text>
                      </View>
                    </View>
                  </View>
                  <View style={styles.heroChevron}>
                    <Ionicons name="chevron-forward" size={20} color={COLORS.gold} />
                  </View>
                </View>
                <View style={styles.heroCardFooter}>
                  <Text style={styles.heroCardFooterText}>TAP TO VIEW FULL PLAYER PROFILE</Text>
                  <Ionicons name="star" size={10} color={COLORS.gold} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Content Feed */}
        <View style={[styles.section, { marginBottom: 32 }]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>CLUB INSIGHTS</Text>
          </View>
          {feedItems.map((item) => (
            <FeedCard key={item.id} item={item} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  scroll: { flex: 1, backgroundColor: COLORS.navy },

  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  welcomeLabel: { fontFamily: FONTS.body, fontSize: 11, letterSpacing: 2, color: COLORS.gold, marginBottom: 4 },
  welcomeName: { fontFamily: FONTS.display, fontSize: 38, letterSpacing: 2, color: COLORS.white, lineHeight: 38 },
  teamBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8,
    backgroundColor: 'rgba(212,168,83,0.12)', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start',
    borderWidth: 1, borderColor: COLORS.border,
  },
  teamBadgeText: { fontFamily: FONTS.bodyMedium, fontSize: 11, color: COLORS.gold, letterSpacing: 0.5 },
  headerAvatar: {
    width: 52, height: 52, borderRadius: 26,
    borderWidth: 2, borderColor: COLORS.gold, overflow: 'hidden',
  },
  headerAvatarImg: { width: 52, height: 52 },

  section: { paddingHorizontal: 20, marginTop: 28 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  sectionTitle: { fontFamily: FONTS.display, fontSize: 20, letterSpacing: 2, color: COLORS.white },
  sectionLink: { fontFamily: FONTS.bodyMedium, fontSize: 11, color: COLORS.gold, letterSpacing: 1 },
  horizontalList: { paddingRight: 20, gap: 12 },

  scheduleCard: {
    width: 150, backgroundColor: COLORS.navyCard, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.cardBorder, padding: 14,
  },
  scheduleCardGame: { borderColor: COLORS.border },
  scheduleTypeBadge: {
    borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2,
    alignSelf: 'flex-start', marginBottom: 10,
  },
  scheduleTypeText: { fontFamily: FONTS.bodyBold, fontSize: 9, letterSpacing: 1, color: COLORS.navy },
  scheduleDate: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.white, marginBottom: 2 },
  scheduleTime: { fontFamily: FONTS.body, fontSize: 18, color: COLORS.gold, marginBottom: 6 },
  scheduleLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  scheduleLocation: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted, flex: 1 },
  scheduleOpponent: { fontFamily: FONTS.bodyMedium, fontSize: 11, color: COLORS.white, marginTop: 6 },

  heroCard: {
    borderRadius: 14, overflow: 'hidden',
    borderWidth: 1.5, borderColor: COLORS.gold,
  },
  heroCardGoldBorder: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 2,
    backgroundColor: COLORS.gold,
  },
  headerAvatarPhoto: { width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: COLORS.gold, overflow: 'hidden' },
  headerAvatarPhotoImg: { width: 52, height: 52 },
  heroPhotoCircle: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: COLORS.gold, overflow: 'hidden' },
  heroPhotoImg: { width: 60, height: 60 },
  heroCardContent: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  heroPlayerPhoto: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, borderColor: COLORS.gold },
  heroPlayerInfo: { flex: 1 },
  heroPlayerName: { fontFamily: FONTS.display, fontSize: 22, letterSpacing: 1.5, color: COLORS.white },
  heroPlayerTeam: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.gold, marginBottom: 10 },
  heroStatsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroStat: { alignItems: 'center' },
  heroStatValue: { fontFamily: FONTS.display, fontSize: 20, color: COLORS.white, lineHeight: 20 },
  heroStatLabel: { fontFamily: FONTS.body, fontSize: 9, color: COLORS.textMuted, marginTop: 2, letterSpacing: 0.5 },
  heroStatDivider: { width: 1, height: 24, backgroundColor: COLORS.cardBorder },
  heroChevron: { paddingLeft: 4 },
  heroCardFooter: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: 'rgba(212,168,83,0.08)', paddingVertical: 8,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  heroCardFooterText: { fontFamily: FONTS.bodyMedium, fontSize: 10, color: COLORS.gold, letterSpacing: 1 },

  feedCard: {
    backgroundColor: COLORS.navyCard, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.cardBorder,
    overflow: 'hidden', marginBottom: 14,
  },
  feedImage: { width: '100%', height: 160 },
  feedGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 80 },
  feedContent: { padding: 16, paddingTop: 12 },
  feedMeta: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  feedReadTime: { fontFamily: FONTS.bodyMedium, fontSize: 10, color: COLORS.gold, letterSpacing: 1 },
  feedTitle: { fontFamily: FONTS.display, fontSize: 22, letterSpacing: 0.5, color: COLORS.white, marginBottom: 6, lineHeight: 24 },
  feedExcerpt: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted, lineHeight: 19 },
});
