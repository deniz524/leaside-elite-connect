import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS } from '@/constants/theme';
import { Event } from '@/types';
import { useIsWebDesktop } from '@/hooks/useIsWebDesktop';
import { WebShell } from '@/components/web/WebShell';
import { WebSchedule } from '@/components/web/WebSchedule';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const SHORT_DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function formatFull(dateStr: string) {
  const d = new Date(dateStr);
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function EventCard({ event }: { event: Event }) {
  const router = useRouter();
  const isGame = event.type === 'game';
  const goingCount = Object.values(event.rsvps).filter(v => v === 'going').length;
  const total = Object.keys(event.rsvps).length;

  return (
    <TouchableOpacity
      style={styles.eventCard}
      onPress={() => router.push(`/event/${event.id}`)}
      activeOpacity={0.85}
    >
      <View style={[styles.eventTypeStripe, { backgroundColor: isGame ? COLORS.gold : COLORS.practice }]} />
      <View style={styles.eventCardInner}>
        <View style={styles.eventLeft}>
          <View style={[styles.eventTypeBadge, { backgroundColor: isGame ? COLORS.gold : COLORS.practice }]}>
            <Text style={styles.eventTypeBadgeText}>{isGame ? '⚽ GAME' : '🏃 PRACTICE'}</Text>
          </View>
          <Text style={styles.eventTitle}>{event.title}</Text>
          {isGame && event.opponent && (
            <Text style={styles.eventOpponent}>vs {event.opponent}</Text>
          )}
          <View style={styles.eventMetaRow}>
            <Ionicons name="time-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.eventMeta}>{event.time}</Text>
          </View>
          <View style={styles.eventMetaRow}>
            <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.eventMeta}>{event.location}</Text>
          </View>
        </View>
        <View style={styles.eventRight}>
          <Text style={styles.eventDayNum}>{new Date(event.date).getDate()}</Text>
          <Text style={styles.eventMonth}>{MONTHS[new Date(event.date).getMonth()].toUpperCase()}</Text>
          <Text style={styles.eventDayName}>{SHORT_DAYS[new Date(event.date).getDay()].toUpperCase()}</Text>
          <View style={styles.attendancePill}>
            <Text style={styles.attendanceText}>{goingCount}/{total}</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color={COLORS.gold} style={{ marginTop: 8 }} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default function ScheduleScreen() {
  const { events, team } = useApp();
  const isWebDesktop = useIsWebDesktop();

  if (isWebDesktop) {
    return (
      <WebShell>
        <WebSchedule />
      </WebShell>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerLabel}>SCHEDULE</Text>
        <Text style={styles.headerTeam}>{team.name}</Text>
      </View>
      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {events.length === 0 ? (
            <Text style={styles.emptyText}>No upcoming events.</Text>
          ) : (
            events.map((event) => (
              <View key={event.id}>
                <Text style={styles.dateHeader}>{formatFull(event.date)}</Text>
                <EventCard event={event} />
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  header: {
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder,
  },
  headerLabel: { fontFamily: FONTS.body, fontSize: 11, letterSpacing: 2, color: COLORS.gold },
  headerTeam: { fontFamily: FONTS.display, fontSize: 34, letterSpacing: 2, color: COLORS.white },
  scroll: { flex: 1 },
  content: { padding: 20, gap: 4 },
  emptyText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.textMuted, textAlign: 'center', marginTop: 40 },

  dateHeader: {
    fontFamily: FONTS.bodyMedium, fontSize: 11, letterSpacing: 1.5,
    color: COLORS.gold, marginBottom: 8, marginTop: 16,
    textTransform: 'uppercase',
  },
  eventCard: {
    backgroundColor: COLORS.navyCard,
    borderRadius: 14, overflow: 'hidden',
    borderWidth: 1, borderColor: COLORS.cardBorder,
    flexDirection: 'row', marginBottom: 8,
  },
  eventTypeStripe: { width: 4 },
  eventCardInner: { flex: 1, flexDirection: 'row', padding: 16 },
  eventLeft: { flex: 1, gap: 4 },
  eventRight: { alignItems: 'center', justifyContent: 'center', paddingLeft: 12, minWidth: 60 },

  eventTypeBadge: {
    borderRadius: 4, paddingHorizontal: 7, paddingVertical: 2,
    alignSelf: 'flex-start', marginBottom: 4,
  },
  eventTypeBadgeText: { fontFamily: FONTS.bodyBold, fontSize: 9, letterSpacing: 0.8, color: COLORS.navy },
  eventTitle: { fontFamily: FONTS.display, fontSize: 20, letterSpacing: 0.5, color: COLORS.white },
  eventOpponent: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.textMuted },
  eventMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  eventMeta: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },

  eventDayNum: { fontFamily: FONTS.display, fontSize: 32, color: COLORS.white, lineHeight: 32 },
  eventMonth: { fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.gold, letterSpacing: 1 },
  eventDayName: { fontFamily: FONTS.body, fontSize: 9, color: COLORS.textMuted, letterSpacing: 0.5, marginTop: 2 },
  attendancePill: {
    backgroundColor: 'rgba(212,168,83,0.15)', borderRadius: 10,
    paddingHorizontal: 6, paddingVertical: 2, marginTop: 6,
    borderWidth: 1, borderColor: COLORS.border,
  },
  attendanceText: { fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.gold },
});
