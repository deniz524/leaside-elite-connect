import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';
import { PageHeader } from './PageHeader';
import { SectionCard } from './SectionCard';
import { Pill } from './Pill';
import { Event } from '@/types';

const MONTHS_LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTHS_SHORT = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const DAYS_LONG = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

type Filter = 'all' | 'game' | 'practice';

function ScheduleItem({ event, onPress }: { event: Event; onPress: () => void }) {
  const d = new Date(event.date);
  const isGame = event.type === 'game';
  const going    = Object.values(event.rsvps).filter(v => v === 'going').length;
  const maybe    = Object.values(event.rsvps).filter(v => v === 'maybe').length;
  const notGoing = Object.values(event.rsvps).filter(v => v === 'not_going').length;
  const total = Object.keys(event.rsvps).length;
  const pct = Math.round((going / Math.max(total, 1)) * 100);

  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: any) => [itemStyles.row, hovered && itemStyles.rowHover]}
    >
      <View style={itemStyles.dateBlock}>
        <Text style={itemStyles.dateMonth}>{MONTHS_SHORT[d.getMonth()]}</Text>
        <Text style={itemStyles.dateDay}>{d.getDate()}</Text>
        <Text style={itemStyles.dateWeek}>{DAYS_LONG[d.getDay()].slice(0,3).toUpperCase()}</Text>
      </View>

      <View style={itemStyles.divider} />

      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={itemStyles.metaTop}>
          <Pill label={isGame ? 'GAME' : 'PRACTICE'} tone={isGame ? 'warn' : 'info'} />
          <Text style={itemStyles.timeChip}>{event.time}</Text>
        </View>
        <Text style={itemStyles.title}>
          {isGame && event.opponent ? `vs ${event.opponent}` : event.title}
        </Text>
        <View style={itemStyles.subMeta}>
          <Ionicons name="location-outline" size={13} color={LIGHT.inkMuted} />
          <Text style={itemStyles.subText}>{event.location}</Text>
          <View style={itemStyles.subDot} />
          <Ionicons name="people-outline" size={13} color={LIGHT.inkMuted} />
          <Text style={itemStyles.subText}>{total} invited</Text>
        </View>
      </View>

      <View style={itemStyles.rsvpStats}>
        <View style={itemStyles.rsvpRow}>
          <View style={[itemStyles.rsvpDot, { backgroundColor: LIGHT.emeraldFg }]} />
          <Text style={itemStyles.rsvpNum}>{going}</Text>
          <Text style={itemStyles.rsvpLabel}>going</Text>
        </View>
        <View style={itemStyles.rsvpRow}>
          <View style={[itemStyles.rsvpDot, { backgroundColor: LIGHT.goldFg }]} />
          <Text style={itemStyles.rsvpNum}>{maybe}</Text>
          <Text style={itemStyles.rsvpLabel}>maybe</Text>
        </View>
        <View style={itemStyles.rsvpRow}>
          <View style={[itemStyles.rsvpDot, { backgroundColor: LIGHT.coralFg }]} />
          <Text style={itemStyles.rsvpNum}>{notGoing}</Text>
          <Text style={itemStyles.rsvpLabel}>out</Text>
        </View>
      </View>

      <View style={itemStyles.attendanceWrap}>
        <Text style={itemStyles.attendancePct}>{pct}<Text style={itemStyles.attendancePctUnit}>%</Text></Text>
        <Text style={itemStyles.attendanceLabel}>ATTEND</Text>
      </View>

      <Ionicons name="chevron-forward" size={16} color={LIGHT.inkDim} />
    </Pressable>
  );
}

function FilterChip({ label, count, active, onPress }: {
  label: string; count: number; active: boolean; onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: any) => [
        chipStyles.chip,
        hovered && !active && chipStyles.chipHover,
        active && chipStyles.chipActive,
      ]}
    >
      <Text style={[chipStyles.label, active && chipStyles.labelActive]}>{label}</Text>
      <View style={[chipStyles.count, active && chipStyles.countActive]}>
        <Text style={[chipStyles.countText, active && chipStyles.countTextActive]}>{count}</Text>
      </View>
    </Pressable>
  );
}

export function WebSchedule() {
  const { events, team } = useApp();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');

  const gameCount     = events.filter(e => e.type === 'game').length;
  const practiceCount = events.filter(e => e.type === 'practice').length;

  const filtered = events.filter(e => filter === 'all' ? true : e.type === filter);

  return (
    <View>
      <PageHeader
        eyebrow="Calendar"
        title="Schedule"
        subtitle={`Upcoming games and practices for ${team.name}.`}
        right={
          <Pressable
            style={({ hovered }: any) => [headerStyles.btn, hovered && headerStyles.btnHover]}
          >
            <Ionicons name="add" size={15} color="#fff" />
            <Text style={headerStyles.btnText}>Add Event</Text>
          </Pressable>
        }
      />

      <View style={chipStyles.row}>
        <FilterChip label="All Events" count={events.length}     active={filter === 'all'}      onPress={() => setFilter('all')} />
        <FilterChip label="Games"      count={gameCount}         active={filter === 'game'}     onPress={() => setFilter('game')} />
        <FilterChip label="Practices"  count={practiceCount}     active={filter === 'practice'} onPress={() => setFilter('practice')} />
      </View>

      <SectionCard
        title={filter === 'all' ? 'All upcoming' : filter === 'game' ? 'Game schedule' : 'Practice schedule'}
        eyebrow="Next 30 days"
        bodyPadding={false}
      >
        <View style={{ paddingHorizontal: 6, paddingVertical: 6 }}>
          {filtered.length === 0 ? (
            <View style={emptyStyles.wrap}>
              <Text style={emptyStyles.text}>No events match this filter.</Text>
            </View>
          ) : (
            filtered.map((e) => (
              <ScheduleItem
                key={e.id}
                event={e}
                onPress={() => router.push(`/event/${e.id}`)}
              />
            ))
          )}
        </View>
      </SectionCard>
    </View>
  );
}

const headerStyles = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: LIGHT.ink,
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 10,
  },
  btnHover: { backgroundColor: '#1a2d48' },
  btnText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: '#fff' },
});

const chipStyles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10, marginBottom: 20, flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: LIGHT.paper,
    borderWidth: 1, borderColor: LIGHT.hairline,
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 999,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  chipHover: { borderColor: LIGHT.goldDeep, backgroundColor: LIGHT.creamSoft },
  chipActive: { backgroundColor: LIGHT.ink, borderColor: LIGHT.ink },
  label: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },
  labelActive: { color: '#fff' },
  count: {
    backgroundColor: LIGHT.creamSoft,
    paddingHorizontal: 7, paddingVertical: 1,
    borderRadius: 999, minWidth: 22, alignItems: 'center',
  },
  countActive: { backgroundColor: 'rgba(255,255,255,0.12)' },
  countText: { fontFamily: WEB_FONTS.bold, fontSize: 11, color: LIGHT.inkSoft },
  countTextActive: { color: '#fff' },
});

const itemStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 22,
    paddingHorizontal: 16, paddingVertical: 18,
    borderRadius: 12,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  rowHover: { backgroundColor: LIGHT.creamSoft },
  dateBlock: {
    width: 68, alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairlineSoft,
  },
  dateMonth: { fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.6, color: LIGHT.goldDeep, textTransform: 'uppercase' },
  dateDay:   { fontFamily: WEB_FONTS.heading, fontSize: 24, color: LIGHT.ink, lineHeight: 28, letterSpacing: -0.4 },
  dateWeek:  { fontFamily: WEB_FONTS.body, fontSize: 10, letterSpacing: 0.4, color: LIGHT.inkMuted, marginTop: 2, textTransform: 'uppercase' },

  divider: { width: 1, alignSelf: 'stretch', backgroundColor: LIGHT.hairlineSoft },

  metaTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  timeChip: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkMuted, letterSpacing: 0 },
  title: { fontFamily: WEB_FONTS.heading, fontSize: 16, color: LIGHT.ink, letterSpacing: -0.2, marginBottom: 5 },
  subMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  subText: { fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted },
  subDot:  { width: 3, height: 3, borderRadius: 2, backgroundColor: LIGHT.inkDim, marginHorizontal: 4 },

  rsvpStats: { gap: 4, minWidth: 90 },
  rsvpRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rsvpDot: { width: 6, height: 6, borderRadius: 3 },
  rsvpNum: { fontFamily: WEB_FONTS.bold, fontSize: 12, color: LIGHT.ink, minWidth: 16 },
  rsvpLabel: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted },

  attendanceWrap: { alignItems: 'center', minWidth: 64 },
  attendancePct: { fontFamily: WEB_FONTS.heading, fontSize: 18, color: LIGHT.goldDeep, lineHeight: 22, letterSpacing: -0.3 },
  attendancePctUnit: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkMuted },
  attendanceLabel: { fontFamily: WEB_FONTS.subheading, fontSize: 9, letterSpacing: 0.5, color: LIGHT.inkMuted, marginTop: 4, textTransform: 'uppercase' },
});

const emptyStyles = StyleSheet.create({
  wrap: { padding: 40, alignItems: 'center' },
  text: { fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.inkMuted },
});
