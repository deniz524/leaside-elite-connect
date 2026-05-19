import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, Platform, TextInput, ScrollView, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';
import { PageHeader } from './PageHeader';
import { SectionCard } from './SectionCard';
import { Pill } from './Pill';
import { Event, RsvpStatus, Team } from '@/types';
import { createEvent, deleteEvent, loadAllTeams } from '@/lib/queries';

const MONTHS_SHORT = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
const DAYS_LONG   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

type Filter = 'all' | 'game' | 'practice';

function googleMapsLink(loc: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc)}`;
}
function appleMapsLink(loc: string) {
  return `https://maps.apple.com/?q=${encodeURIComponent(loc)}`;
}
function mapEmbedSrc(loc: string) {
  return `https://maps.google.com/maps?q=${encodeURIComponent(loc)}&output=embed`;
}

// Plain CSS object for the raw <a> tag (RN's StyleSheet types don't match HTML CSS).
const A_LINK_STYLE: any = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '5px',
  paddingLeft: '10px', paddingRight: '10px', paddingTop: '6px', paddingBottom: '6px',
  backgroundColor: LIGHT.paper,
  borderRadius: '8px',
  borderWidth: '1px', borderStyle: 'solid', borderColor: LIGHT.hairline,
  textDecoration: 'none',
  cursor: 'pointer',
};

// ─── Sub-components ────────────────────────────────────────────────────

function RsvpButton({
  status, label, color, active, onPress,
}: {
  status: RsvpStatus; label: string; color: string; active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: any) => [
        rsvpStyles.btn,
        { borderColor: color },
        hovered && !active && { backgroundColor: `${color}11` },
        active && { backgroundColor: color },
      ]}
    >
      <Text style={[rsvpStyles.label, { color: active ? '#fff' : color }]}>{label}</Text>
    </Pressable>
  );
}

function MapEmbed({ location }: { location: string }) {
  if (Platform.OS !== 'web' || !location) return null;
  return (
    <View style={mapStyles.frameWrap}>
      {/* @ts-ignore — iframe is web-only but RNW accepts raw HTML elements */}
      <iframe
        src={mapEmbedSrc(location)}
        style={{
          width: '100%', height: '100%', border: '0', borderRadius: '12px',
        } as any}
        loading="lazy"
      />
    </View>
  );
}

function EventCard({
  event, isAdmin, myPlayerId, onRsvpChange, onDelete, expanded, onToggleExpand,
}: {
  event: Event;
  isAdmin: boolean;
  myPlayerId: string | null;
  onRsvpChange: (status: RsvpStatus) => void;
  onDelete: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  const d = new Date(event.date + 'T' + parseTimeTo24h(event.time));
  const isGame = event.type === 'game';
  const going    = Object.values(event.rsvps).filter(v => v === 'going').length;
  const maybe    = Object.values(event.rsvps).filter(v => v === 'maybe').length;
  const notGoing = Object.values(event.rsvps).filter(v => v === 'not_going').length;
  const total = Object.keys(event.rsvps).length;
  const pct = Math.round((going / Math.max(total, 1)) * 100);
  const myStatus = myPlayerId ? event.rsvps[myPlayerId] : undefined;

  return (
    <View style={cardStyles.card}>
      <Pressable
        onPress={onToggleExpand}
        style={({ hovered }: any) => [
          cardStyles.head,
          hovered && cardStyles.headHover,
        ]}
      >
        <View style={cardStyles.dateBlock}>
          <Text style={cardStyles.dateMonth}>{MONTHS_SHORT[d.getMonth()]}</Text>
          <Text style={cardStyles.dateDay}>{d.getDate()}</Text>
          <Text style={cardStyles.dateWeek}>{DAYS_LONG[d.getDay()].slice(0,3).toUpperCase()}</Text>
        </View>

        <View style={cardStyles.divider} />

        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={cardStyles.metaTop}>
            <Pill label={isGame ? 'GAME' : 'PRACTICE'} tone={isGame ? 'warn' : 'info'} />
            <Text style={cardStyles.time}>{event.time}</Text>
          </View>
          <Text style={cardStyles.title}>
            {isGame && event.opponent ? `vs ${event.opponent}` : event.title}
          </Text>
          <View style={cardStyles.subMeta}>
            <Ionicons name="location-outline" size={13} color={LIGHT.inkMuted} />
            <Text style={cardStyles.subText}>{event.location}</Text>
          </View>
        </View>

        <View style={cardStyles.rsvpStats}>
          <View style={cardStyles.rsvpRow}>
            <View style={[cardStyles.rsvpDot, { backgroundColor: LIGHT.emeraldFg }]} />
            <Text style={cardStyles.rsvpNum}>{going}</Text>
            <Text style={cardStyles.rsvpLabel}>going</Text>
          </View>
          <View style={cardStyles.rsvpRow}>
            <View style={[cardStyles.rsvpDot, { backgroundColor: LIGHT.goldFg }]} />
            <Text style={cardStyles.rsvpNum}>{maybe}</Text>
            <Text style={cardStyles.rsvpLabel}>maybe</Text>
          </View>
          <View style={cardStyles.rsvpRow}>
            <View style={[cardStyles.rsvpDot, { backgroundColor: LIGHT.coralFg }]} />
            <Text style={cardStyles.rsvpNum}>{notGoing}</Text>
            <Text style={cardStyles.rsvpLabel}>out</Text>
          </View>
        </View>

        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={16} color={LIGHT.inkDim}
        />
      </Pressable>

      {expanded ? (
        <View style={cardStyles.expanded}>
          <View style={cardStyles.expandedGrid}>
            <View style={{ flex: 1, minWidth: 220, gap: 14 }}>
              <View>
                <Text style={cardStyles.expandedLabel}>LOCATION</Text>
                <Text style={cardStyles.expandedValue}>{event.location}</Text>
                <View style={cardStyles.linkRow}>
                  {Platform.OS === 'web' ? (
                    <>
                      {/* @ts-ignore — raw <a> on RNW */}
                      <a href={googleMapsLink(event.location)} target="_blank" rel="noreferrer" style={A_LINK_STYLE}>
                        <Ionicons name="map-outline" size={13} color={LIGHT.blueFg} />
                        <Text style={cardStyles.linkText}>Open in Google Maps</Text>
                      </a>
                      {/* @ts-ignore */}
                      <a href={appleMapsLink(event.location)} target="_blank" rel="noreferrer" style={A_LINK_STYLE}>
                        <Ionicons name="navigate-outline" size={13} color={LIGHT.inkSoft} />
                        <Text style={cardStyles.linkText}>Open in Apple Maps</Text>
                      </a>
                    </>
                  ) : null}
                </View>
              </View>

              {myPlayerId ? (
                <View>
                  <Text style={cardStyles.expandedLabel}>YOUR RSVP</Text>
                  <View style={cardStyles.rsvpRowBtns}>
                    <RsvpButton
                      status="going" label="Going"
                      color={LIGHT.emeraldFg}
                      active={myStatus === 'going'}
                      onPress={() => onRsvpChange('going')}
                    />
                    <RsvpButton
                      status="maybe" label="Maybe"
                      color={LIGHT.goldFg}
                      active={myStatus === 'maybe'}
                      onPress={() => onRsvpChange('maybe')}
                    />
                    <RsvpButton
                      status="not_going" label="Not Going"
                      color={LIGHT.coralFg}
                      active={myStatus === 'not_going'}
                      onPress={() => onRsvpChange('not_going')}
                    />
                  </View>
                </View>
              ) : (
                <View>
                  <Text style={cardStyles.expandedLabel}>ATTENDANCE</Text>
                  <Text style={cardStyles.expandedValue}>{pct}% confirmed ({going}/{Math.max(total, 1)})</Text>
                </View>
              )}

              {isAdmin ? (
                <Pressable
                  onPress={onDelete}
                  style={({ hovered }: any) => [
                    cardStyles.deleteBtn,
                    hovered && cardStyles.deleteBtnHover,
                  ]}
                >
                  <Ionicons name="trash-outline" size={13} color={LIGHT.coralFg} />
                  <Text style={cardStyles.deleteText}>Delete event</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={{ width: 320 }}>
              <MapEmbed location={event.location} />
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function parseTimeTo24h(timeStr: string): string {
  // "4:00 PM" → "16:00:00"
  const m = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return '12:00:00';
  let h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  if (/PM/i.test(m[3]) && h < 12) h += 12;
  if (/AM/i.test(m[3]) && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`;
}

// ─── Filter chip ───────────────────────────────────────────────────────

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

// ─── Create event modal ────────────────────────────────────────────────

function CreateEventModal({
  teams, defaultTeamId, onClose, onCreated,
}: {
  teams: Team[]; defaultTeamId: string | null;
  onClose: () => void; onCreated: () => void;
}) {
  const [type, setType] = useState<'game' | 'practice'>('practice');
  const [teamId, setTeamId] = useState<string>(defaultTeamId ?? (teams[0]?.id ?? ''));
  const [title, setTitle] = useState<string>('Training Session');
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState<string>('16:00');
  const [location, setLocation] = useState<string>('');
  const [opponent, setOpponent] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Auto-set title when type changes
    if (type === 'game' && (title === 'Training Session' || !title.trim())) {
      setTitle('League Match');
    } else if (type === 'practice' && (title === 'League Match' || !title.trim())) {
      setTitle('Training Session');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  async function handleSubmit() {
    setError(null);
    if (!teamId) return setError('Please pick a team.');
    if (!date || !time) return setError('Date and time required.');
    if (!location.trim()) return setError('Please enter a location.');
    if (type === 'game' && !opponent.trim()) return setError('Games need an opponent.');

    // Build ISO timestamp in local time
    const startsAt = new Date(`${date}T${time}:00`).toISOString();
    setSubmitting(true);
    const { error: err } = await createEvent({
      teamId, type,
      title: title.trim() || (type === 'game' ? 'Game' : 'Practice'),
      startsAt, location: location.trim(),
      opponent: type === 'game' ? opponent.trim() : null,
    });
    setSubmitting(false);
    if (err) { setError(err); return; }
    onCreated();
    onClose();
  }

  return (
    <View style={modalStyles.scrim}>
      <Pressable style={modalStyles.scrimPressable} onPress={onClose} />
      <View style={modalStyles.card}>
        <View style={modalStyles.head}>
          <Text style={modalStyles.title}>Add Event</Text>
          <Pressable
            onPress={onClose}
            style={({ hovered }: any) => [modalStyles.close, hovered && modalStyles.closeHover]}
          >
            <Ionicons name="close" size={18} color={LIGHT.inkSoft} />
          </Pressable>
        </View>

        <ScrollView style={{ maxHeight: 520 }}>
          <View style={modalStyles.body}>
            <Text style={modalStyles.label}>Type</Text>
            <View style={modalStyles.typeRow}>
              <Pressable
                onPress={() => setType('practice')}
                style={({ hovered }: any) => [
                  modalStyles.typeBtn,
                  hovered && type !== 'practice' && modalStyles.typeBtnHover,
                  type === 'practice' && modalStyles.typeBtnActive,
                ]}
              >
                <Ionicons name="football-outline" size={14}
                  color={type === 'practice' ? '#fff' : LIGHT.inkSoft} />
                <Text style={[modalStyles.typeText, type === 'practice' && modalStyles.typeTextActive]}>
                  Practice
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setType('game')}
                style={({ hovered }: any) => [
                  modalStyles.typeBtn,
                  hovered && type !== 'game' && modalStyles.typeBtnHover,
                  type === 'game' && modalStyles.typeBtnActive,
                ]}
              >
                <Ionicons name="trophy-outline" size={14}
                  color={type === 'game' ? '#fff' : LIGHT.inkSoft} />
                <Text style={[modalStyles.typeText, type === 'game' && modalStyles.typeTextActive]}>
                  Game
                </Text>
              </Pressable>
            </View>

            <Text style={modalStyles.label}>Team</Text>
            <View style={modalStyles.teamRow}>
              {teams.map(t => (
                <Pressable
                  key={t.id}
                  onPress={() => setTeamId(t.id)}
                  style={({ hovered }: any) => [
                    modalStyles.teamChip,
                    hovered && teamId !== t.id && modalStyles.teamChipHover,
                    teamId === t.id && modalStyles.teamChipActive,
                  ]}
                >
                  <Text style={[modalStyles.teamChipText, teamId === t.id && modalStyles.teamChipTextActive]}>
                    {t.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={modalStyles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={modalStyles.label}>Date</Text>
                {Platform.OS === 'web' ? (
                  // @ts-ignore
                  <input
                    type="date"
                    value={date}
                    onChange={(e: any) => setDate(e.target.value)}
                    style={modalStyles.input as any}
                  />
                ) : (
                  <TextInput value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" style={modalStyles.input} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={modalStyles.label}>Time</Text>
                {Platform.OS === 'web' ? (
                  // @ts-ignore
                  <input
                    type="time"
                    value={time}
                    onChange={(e: any) => setTime(e.target.value)}
                    style={modalStyles.input as any}
                  />
                ) : (
                  <TextInput value={time} onChangeText={setTime} placeholder="16:00" style={modalStyles.input} />
                )}
              </View>
            </View>

            <Text style={modalStyles.label}>Title</Text>
            <TextInput
              value={title} onChangeText={setTitle}
              placeholder="e.g. Training Session"
              placeholderTextColor={LIGHT.inkDim}
              style={modalStyles.input}
            />

            {type === 'game' ? (
              <>
                <Text style={modalStyles.label}>Opponent</Text>
                <TextInput
                  value={opponent} onChangeText={setOpponent}
                  placeholder="e.g. North Toronto FC"
                  placeholderTextColor={LIGHT.inkDim}
                  style={modalStyles.input}
                />
              </>
            ) : null}

            <Text style={modalStyles.label}>Location</Text>
            <TextInput
              value={location} onChangeText={setLocation}
              placeholder="e.g. Leaside Memorial Gardens"
              placeholderTextColor={LIGHT.inkDim}
              style={modalStyles.input}
            />
            <Text style={modalStyles.hint}>
              Any address or place name — Google Maps will auto-resolve it for the embed.
            </Text>

            {error ? <Text style={modalStyles.error}>{error}</Text> : null}
          </View>
        </ScrollView>

        <View style={modalStyles.foot}>
          <Pressable
            onPress={onClose}
            style={({ hovered }: any) => [modalStyles.ghost, hovered && modalStyles.ghostHover]}
          >
            <Text style={modalStyles.ghostText}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={({ hovered }: any) => [
              modalStyles.primary,
              hovered && modalStyles.primaryHover,
              submitting && { opacity: 0.6 },
            ]}
          >
            <Ionicons name="add" size={14} color="#fff" />
            <Text style={modalStyles.primaryText}>{submitting ? 'Creating…' : 'Create Event'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

// ─── Main screen ───────────────────────────────────────────────────────

export function WebSchedule() {
  const router = useRouter();
  const { events, team, currentUser, players, updateRsvp, refreshAll } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [teams, setTeams] = useState<Team[]>([]);

  const isAdmin = currentUser?.role === 'admin';
  const myPlayer = currentUser
    ? players.find(p => p.parentId === currentUser.id)
    : undefined;
  const myPlayerId = myPlayer?.id ?? null;

  useEffect(() => {
    if (isAdmin) loadAllTeams().then(setTeams);
    else setTeams(team.id ? [team] : []);
  }, [isAdmin, team.id]);

  const gameCount = events.filter(e => e.type === 'game').length;
  const practiceCount = events.filter(e => e.type === 'practice').length;

  const filtered = useMemo(
    () => events.filter(e => filter === 'all' ? true : e.type === filter),
    [events, filter],
  );

  async function handleDelete(eventId: string) {
    await deleteEvent(eventId);
    await refreshAll();
  }

  return (
    <View>
      <PageHeader
        eyebrow="Calendar"
        title="Schedule"
        subtitle={
          isAdmin
            ? 'Add games and practices for any team. Parents will see them and can RSVP.'
            : `Upcoming games and practices for ${team.name}.`
        }
        right={
          isAdmin ? (
            <Pressable
              onPress={() => setCreating(true)}
              style={({ hovered }: any) => [headerStyles.btn, hovered && headerStyles.btnHover]}
            >
              <Ionicons name="add" size={15} color="#fff" />
              <Text style={headerStyles.btnText}>Add Event</Text>
            </Pressable>
          ) : undefined
        }
      />

      <View style={chipStyles.row}>
        <FilterChip label="All Events" count={events.length}     active={filter === 'all'}      onPress={() => setFilter('all')} />
        <FilterChip label="Games"      count={gameCount}         active={filter === 'game'}     onPress={() => setFilter('game')} />
        <FilterChip label="Practices"  count={practiceCount}     active={filter === 'practice'} onPress={() => setFilter('practice')} />
      </View>

      {filtered.length === 0 ? (
        <SectionCard title="Upcoming" eyebrow="Schedule">
          <View style={emptyStyles.wrap}>
            <Ionicons name="calendar-outline" size={22} color={LIGHT.inkDim} />
            <Text style={emptyStyles.title}>No events scheduled</Text>
            <Text style={emptyStyles.body}>
              {isAdmin
                ? 'Tap "Add Event" to create your first game or practice.'
                : 'Your coach will add games and practices here.'}
            </Text>
          </View>
        </SectionCard>
      ) : (
        <View style={{ gap: 10 }}>
          {filtered.map(e => (
            <EventCard
              key={e.id}
              event={e}
              isAdmin={isAdmin}
              myPlayerId={myPlayerId}
              expanded={expandedId === e.id}
              onToggleExpand={() => setExpandedId(expandedId === e.id ? null : e.id)}
              onRsvpChange={(s) => myPlayerId && updateRsvp(e.id, myPlayerId, s)}
              onDelete={() => handleDelete(e.id)}
            />
          ))}
        </View>
      )}

      {creating ? (
        <CreateEventModal
          teams={teams}
          defaultTeamId={team.id || null}
          onClose={() => setCreating(false)}
          onCreated={refreshAll}
        />
      ) : null}
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────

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

const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: LIGHT.paper,
    borderRadius: 14,
    borderWidth: 1, borderColor: LIGHT.hairline,
    overflow: 'hidden',
  },
  head: {
    flexDirection: 'row', alignItems: 'center', gap: 22,
    paddingHorizontal: 18, paddingVertical: 18,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  headHover: { backgroundColor: LIGHT.creamSoft },
  dateBlock: {
    width: 68, alignItems: 'center', paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairlineSoft,
  },
  dateMonth: { fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.6, color: LIGHT.goldDeep, textTransform: 'uppercase' },
  dateDay:   { fontFamily: WEB_FONTS.heading, fontSize: 26, color: LIGHT.ink, lineHeight: 28, letterSpacing: -0.4 },
  dateWeek:  { fontFamily: WEB_FONTS.body, fontSize: 10, letterSpacing: 0.4, color: LIGHT.inkMuted, marginTop: 2, textTransform: 'uppercase' },

  divider: { width: 1, alignSelf: 'stretch', backgroundColor: LIGHT.hairlineSoft },

  metaTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  time: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkMuted },
  title: { fontFamily: WEB_FONTS.heading, fontSize: 16, color: LIGHT.ink, letterSpacing: -0.2, marginBottom: 5 },
  subMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  subText: { fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted },

  rsvpStats: { gap: 4, minWidth: 90 },
  rsvpRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rsvpDot: { width: 6, height: 6, borderRadius: 3 },
  rsvpNum: { fontFamily: WEB_FONTS.bold, fontSize: 12, color: LIGHT.ink, minWidth: 16 },
  rsvpLabel: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted },

  expanded: {
    paddingHorizontal: 18, paddingTop: 6, paddingBottom: 18,
    borderTopWidth: 1, borderTopColor: LIGHT.hairlineSoft,
    backgroundColor: LIGHT.creamSoft,
  },
  expandedGrid: { flexDirection: 'row', gap: 22, flexWrap: 'wrap' },
  expandedLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10,
    letterSpacing: 0.8, color: LIGHT.inkMuted,
    textTransform: 'uppercase', marginBottom: 6, marginTop: 8,
  },
  expandedValue: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },
  linkRow: { flexDirection: 'row', gap: 8, marginTop: 8, flexWrap: 'wrap' },
  linkText: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkSoft },

  rsvpRowBtns: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },

  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: LIGHT.coralBg,
    borderRadius: 8, borderWidth: 1, borderColor: 'rgba(199,85,58,0.30)',
    marginTop: 6,
  },
  deleteBtnHover: { borderColor: LIGHT.coralFg },
  deleteText: { fontFamily: WEB_FONTS.subheading, fontSize: 11, color: LIGHT.coralFg },
});

const rsvpStyles = StyleSheet.create({
  btn: {
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 999, borderWidth: 1.5,
    backgroundColor: LIGHT.paper,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  label: { fontFamily: WEB_FONTS.subheading, fontSize: 12 },
});

const mapStyles = StyleSheet.create({
  frameWrap: {
    width: '100%', aspectRatio: 16 / 10,
    borderRadius: 12, overflow: 'hidden',
    borderWidth: 1, borderColor: LIGHT.hairline,
    backgroundColor: LIGHT.creamSoft,
  },
});

const emptyStyles = StyleSheet.create({
  wrap: { padding: 40, alignItems: 'center', gap: 6 },
  title: { fontFamily: WEB_FONTS.heading, fontSize: 14, color: LIGHT.ink, marginTop: 6 },
  body: {
    fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted,
    textAlign: 'center', maxWidth: 360, lineHeight: 17,
  },
});

const modalStyles = StyleSheet.create({
  scrim: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(13,27,46,0.45)',
    alignItems: 'center', justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ position: 'fixed' as any, zIndex: 1000 } as any) : null),
  },
  scrimPressable: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
  },
  card: {
    width: '100%', maxWidth: 520,
    backgroundColor: LIGHT.paper, borderRadius: 18,
    borderWidth: 1, borderColor: LIGHT.hairline,
    overflow: 'hidden',
  },
  head: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 22, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: LIGHT.hairlineSoft,
  },
  title: { fontFamily: WEB_FONTS.heading, fontSize: 17, color: LIGHT.ink, letterSpacing: -0.2 },
  close: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  closeHover: { backgroundColor: LIGHT.creamSoft },

  body: { padding: 22, gap: 4 },
  label: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkSoft, marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: LIGHT.paperWarm,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11,
    fontFamily: WEB_FONTS.body, fontSize: 14, color: LIGHT.ink,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  hint: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 4 },
  error: {
    fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.coralFg,
    marginTop: 12,
    backgroundColor: LIGHT.coralBg,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
  },

  row2: { flexDirection: 'row', gap: 10 },

  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: 10,
    backgroundColor: LIGHT.paperWarm,
    borderWidth: 1, borderColor: LIGHT.hairline,
  },
  typeBtnHover: { borderColor: LIGHT.goldDeep },
  typeBtnActive: { backgroundColor: LIGHT.ink, borderColor: LIGHT.ink },
  typeText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },
  typeTextActive: { color: '#fff' },

  teamRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  teamChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999,
    borderWidth: 1, borderColor: LIGHT.hairline,
    backgroundColor: LIGHT.paperWarm,
  },
  teamChipHover: { borderColor: LIGHT.goldDeep },
  teamChipActive: { backgroundColor: LIGHT.ink, borderColor: LIGHT.ink },
  teamChipText: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.ink },
  teamChipTextActive: { color: '#fff' },

  foot: {
    flexDirection: 'row', justifyContent: 'flex-end', gap: 8,
    paddingHorizontal: 22, paddingVertical: 16,
    borderTopWidth: 1, borderTopColor: LIGHT.hairlineSoft,
    backgroundColor: LIGHT.creamSoft,
  },
  ghost: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
    backgroundColor: LIGHT.paper, borderWidth: 1, borderColor: LIGHT.hairline,
  },
  ghostHover: { borderColor: LIGHT.ink },
  ghostText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },

  primary: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
    backgroundColor: LIGHT.ink,
  },
  primaryHover: { backgroundColor: '#1a2d48' },
  primaryText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: '#fff' },
});
