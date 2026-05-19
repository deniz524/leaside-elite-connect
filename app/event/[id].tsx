import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS } from '@/constants/theme';
import { RsvpStatus } from '@/types';
import { DEMO_PLAYERS } from '@/data/demo';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

type RsvpOption = { status: RsvpStatus; label: string; icon: string; color: string };

const RSVP_OPTIONS: RsvpOption[] = [
  { status: 'going',     label: 'GOING',     icon: '✓', color: COLORS.success },
  { status: 'not_going', label: 'NOT GOING', icon: '✗', color: COLORS.danger  },
  { status: 'maybe',     label: 'MAYBE',     icon: '?', color: COLORS.maybe   },
];

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { events, currentUser, updateRsvp, players } = useApp();

  const event = events.find((e) => e.id === id);

  if (!event) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.notFound}>Event not found.</Text>
      </SafeAreaView>
    );
  }

  const isGame = event.type === 'game';
  const d = new Date(event.date);
  const dateStr = `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;

  const goingCount = Object.values(event.rsvps).filter((v) => v === 'going').length;
  const totalPlayers = Object.keys(event.rsvps).length;

  const myPlayer = currentUser
    ? players.find(p => p.parentId === currentUser.id)
    : undefined;
  const myPlayerId = myPlayer?.id;
  const myRsvp = myPlayerId ? event.rsvps[myPlayerId] : undefined;
  const role = currentUser?.role;
  const canRsvp = role === 'parent' && !!myPlayerId;
  const canSeeAll = role === 'admin' || role === 'coach' || role === 'head_coach';

  const handleRsvp = (status: RsvpStatus) => {
    if (myPlayerId) updateRsvp(event.id, myPlayerId, status);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Event header */}
        <LinearGradient
          colors={[isGame ? 'rgba(212,168,83,0.15)' : 'rgba(58,123,213,0.15)', COLORS.navy]}
          style={styles.eventHeader}
        >
          <View style={[styles.typeBadge, { backgroundColor: isGame ? COLORS.gold : COLORS.practice }]}>
            <Text style={styles.typeBadgeText}>{isGame ? '⚽ GAME' : '🏃 PRACTICE'}</Text>
          </View>
          <Text style={styles.eventTitle}>{event.title}</Text>
          {isGame && event.opponent && (
            <Text style={styles.opponent}>vs {event.opponent}</Text>
          )}
          <View style={styles.metaGrid}>
            <View style={styles.metaItem}>
              <Ionicons name="calendar" size={16} color={COLORS.gold} />
              <Text style={styles.metaLabel}>DATE</Text>
              <Text style={styles.metaValue}>{dateStr}</Text>
            </View>
            <View style={styles.metaDivider} />
            <View style={styles.metaItem}>
              <Ionicons name="time" size={16} color={COLORS.gold} />
              <Text style={styles.metaLabel}>TIME</Text>
              <Text style={styles.metaValue}>{event.time}</Text>
            </View>
          </View>
          <View style={styles.locationRow}>
            <Ionicons name="location" size={14} color={COLORS.gold} />
            <Text style={styles.locationText}>{event.location}</Text>
          </View>
        </LinearGradient>

        {/* Attendance summary */}
        <View style={styles.attendanceCard}>
          <View style={styles.attendanceNumbers}>
            <View style={styles.attendanceStat}>
              <Text style={styles.attendanceNum}>{goingCount}</Text>
              <Text style={styles.attendanceLabel}>GOING</Text>
            </View>
            <View style={styles.attendanceDivider} />
            <View style={styles.attendanceStat}>
              <Text style={styles.attendanceNum}>{totalPlayers - goingCount}</Text>
              <Text style={styles.attendanceLabel}>NOT CONFIRMED</Text>
            </View>
            <View style={styles.attendanceDivider} />
            <View style={styles.attendanceStat}>
              <Text style={styles.attendanceNum}>{totalPlayers}</Text>
              <Text style={styles.attendanceLabel}>TOTAL</Text>
            </View>
          </View>
          <View style={styles.attendanceBarBg}>
            <View
              style={[styles.attendanceBarFill, { width: `${(goingCount / totalPlayers) * 100}%` as any }]}
            />
          </View>
          <Text style={styles.attendanceSummary}>
            {goingCount} of {totalPlayers} players confirmed
          </Text>
        </View>

        {/* My RSVP */}
        {canRsvp && (
          <View style={styles.rsvpSection}>
            <Text style={styles.rsvpTitle}>YOUR RSVP</Text>
            <View style={styles.rsvpOptions}>
              {RSVP_OPTIONS.map((opt) => {
                const selected = myRsvp === opt.status;
                return (
                  <TouchableOpacity
                    key={opt.status}
                    style={[styles.rsvpBtn, selected && { borderColor: opt.color, backgroundColor: `${opt.color}18` }]}
                    onPress={() => handleRsvp(opt.status)}
                    activeOpacity={0.8}
                  >
                    <Text style={[styles.rsvpBtnIcon, { color: selected ? opt.color : COLORS.textMuted }]}>
                      {opt.icon}
                    </Text>
                    <Text style={[styles.rsvpBtnLabel, { color: selected ? opt.color : COLORS.textMuted }]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Full attendance list for coaches/admins */}
        {canSeeAll && (
          <View style={styles.attendanceList}>
            <Text style={styles.attendanceListTitle}>PLAYER ATTENDANCE</Text>
            <View style={styles.attendanceListCard}>
              {DEMO_PLAYERS.map((player) => {
                const status = event.rsvps[player.id];
                const opt = RSVP_OPTIONS.find((o) => o.status === status);
                return (
                  <View key={player.id} style={styles.attendanceRow}>
                    <PlayerAvatar size={36} jerseyNumber={player.jerseyNumber} />
                    <View style={styles.attendanceInfo}>
                      <Text style={styles.attendancePlayerName}>{player.name}</Text>
                      <Text style={styles.attendanceJersey}>#{player.jerseyNumber}</Text>
                    </View>
                    {opt ? (
                      <View style={[styles.attendanceStatusBadge, { borderColor: opt.color }]}>
                        <Text style={[styles.attendanceStatusText, { color: opt.color }]}>
                          {opt.label}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.attendanceStatusBadge}>
                        <Text style={styles.attendanceStatusText}>PENDING</Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  notFound: { color: COLORS.white, textAlign: 'center', marginTop: 40, fontFamily: FONTS.body },

  eventHeader: { padding: 24, paddingTop: 20 },
  typeBadge: {
    borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4,
    alignSelf: 'flex-start', marginBottom: 10,
  },
  typeBadgeText: { fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.navy, letterSpacing: 0.8 },
  eventTitle: { fontFamily: FONTS.display, fontSize: 32, letterSpacing: 1, color: COLORS.white, lineHeight: 32 },
  opponent: { fontFamily: FONTS.bodyMedium, fontSize: 14, color: COLORS.gold, marginTop: 4, marginBottom: 8 },
  metaGrid: { flexDirection: 'row', marginTop: 20, marginBottom: 14 },
  metaItem: { flex: 1, gap: 4, alignItems: 'center' },
  metaDivider: { width: 1, backgroundColor: COLORS.cardBorder, marginHorizontal: 16 },
  metaLabel: { fontFamily: FONTS.body, fontSize: 9, letterSpacing: 1.5, color: COLORS.textMuted },
  metaValue: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.white, textAlign: 'center' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted },

  attendanceCard: {
    margin: 20, marginTop: 0,
    backgroundColor: COLORS.navyCard, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.cardBorder, padding: 16,
  },
  attendanceNumbers: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 16 },
  attendanceStat: { alignItems: 'center' },
  attendanceNum: { fontFamily: FONTS.display, fontSize: 28, color: COLORS.gold, lineHeight: 28 },
  attendanceLabel: { fontFamily: FONTS.body, fontSize: 9, color: COLORS.textMuted, letterSpacing: 1, marginTop: 2 },
  attendanceDivider: { width: 1, backgroundColor: COLORS.cardBorder },
  attendanceBarBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 3, overflow: 'hidden', marginBottom: 8 },
  attendanceBarFill: { height: '100%', borderRadius: 3, backgroundColor: COLORS.success },
  attendanceSummary: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, textAlign: 'center' },

  rsvpSection: { paddingHorizontal: 20, marginBottom: 24 },
  rsvpTitle: { fontFamily: FONTS.display, fontSize: 18, letterSpacing: 2, color: COLORS.white, marginBottom: 14 },
  rsvpOptions: { flexDirection: 'row', gap: 10 },
  rsvpBtn: {
    flex: 1, alignItems: 'center', paddingVertical: 16, borderRadius: 12,
    borderWidth: 1.5, borderColor: COLORS.cardBorder, backgroundColor: COLORS.navyCard,
  },
  rsvpBtnIcon: { fontFamily: FONTS.display, fontSize: 22, marginBottom: 4 },
  rsvpBtnLabel: { fontFamily: FONTS.bodyBold, fontSize: 9, letterSpacing: 1 },

  attendanceList: { paddingHorizontal: 20, marginBottom: 40 },
  attendanceListTitle: { fontFamily: FONTS.display, fontSize: 18, letterSpacing: 2, color: COLORS.white, marginBottom: 14 },
  attendanceListCard: {
    backgroundColor: COLORS.navyCard, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.cardBorder, overflow: 'hidden',
  },
  attendanceRow: {
    flexDirection: 'row', alignItems: 'center', padding: 12,
    borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder, gap: 12,
  },
  attendanceAvatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: COLORS.cardBorder },
  attendanceInfo: { flex: 1 },
  attendancePlayerName: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.white },
  attendanceJersey: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted },
  attendanceStatusBadge: {
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1, borderColor: COLORS.textDim,
  },
  attendanceStatusText: { fontFamily: FONTS.bodyBold, fontSize: 9, color: COLORS.textDim, letterSpacing: 0.5 },
});
