import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, Image, StyleSheet, Pressable, ScrollView, Platform, TextInput, Animated, Easing,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WEB_FONTS, LIGHT, TIERS } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { Pill } from './Pill';
import { SectionCard } from './SectionCard';
import { Badge, FifaAttributes, Player } from '@/types';
import { updatePlayer, uploadPlayerPhoto } from '@/lib/queries';

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function getTier(points: number) {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (points >= TIERS[i].minPoints) return TIERS[i];
  }
  return TIERS[0];
}

function overallRating(a: FifaAttributes): number {
  const sum = a.pac + a.sho + a.pas + a.dri + a.def + a.phy;
  return Math.round(sum / 6);
}

const ATTR_KEYS: { key: keyof FifaAttributes; full: string; short: string }[] = [
  { key: 'pac', full: 'Pace',      short: 'PAC' },
  { key: 'sho', full: 'Shooting',  short: 'SHO' },
  { key: 'pas', full: 'Passing',   short: 'PAS' },
  { key: 'dri', full: 'Dribbling', short: 'DRI' },
  { key: 'def', full: 'Defending', short: 'DEF' },
  { key: 'phy', full: 'Physical',  short: 'PHY' },
];

// ────────────────────────────────────────────────────────────────────────

interface DraftState {
  full_name: string;
  jersey_number: number | null;
  position: string | null;
  games_played: number;
  attendance_pct: number;
  goals: number;
  assists: number;
  effort_rating: number;
  points: number;
  attributes: FifaAttributes;
  photo_url: string | null;
}

function playerToDraft(p: Player): DraftState {
  return {
    full_name:     p.name,
    jersey_number: p.jerseyNumber || null,
    position:      p.position ?? null,
    games_played:  p.stats.gamesPlayed,
    attendance_pct: p.stats.attendance,
    goals:         p.stats.goals,
    assists:       p.stats.assists,
    effort_rating: p.stats.effortRating,
    points:        p.points,
    attributes:    p.attributes,
    photo_url:     p.photo ?? null,
  };
}

// ────────────────────────────────────────────────────────────────────────
// Tiny reusable input helpers

function NumInput({
  value, onChangeNumber, min, max, step = 1, suffix,
}: {
  value: number;
  onChangeNumber: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);

  function commit(t: string) {
    let n = step < 1 ? parseFloat(t) : parseInt(t, 10);
    if (Number.isNaN(n)) n = 0;
    if (min !== undefined) n = Math.max(n, min);
    if (max !== undefined) n = Math.min(n, max);
    onChangeNumber(n);
    setText(String(n));
  }
  return (
    <View style={inputStyles.numWrap}>
      <TextInput
        value={text}
        onChangeText={setText}
        onBlur={() => commit(text)}
        keyboardType="numeric"
        style={inputStyles.numInput}
      />
      {suffix ? <Text style={inputStyles.suffix}>{suffix}</Text> : null}
    </View>
  );
}

function TxtInput({
  value, onChangeText, placeholder, style,
}: {
  value: string;
  onChangeText: (s: string) => void;
  placeholder?: string;
  style?: any;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={LIGHT.inkDim}
      style={[inputStyles.textInput, style]}
    />
  );
}

// ────────────────────────────────────────────────────────────────────────

function AttributeBar({
  full, short, value, editing, onChange,
}: {
  full: string; short: string; value: number;
  editing: boolean; onChange: (n: number) => void;
}) {
  return (
    <View style={attrStyles.row}>
      <View style={attrStyles.labelCol}>
        <Text style={attrStyles.short}>{short}</Text>
        <Text style={attrStyles.full}>{full}</Text>
      </View>
      <View style={attrStyles.barWrap}>
        <View style={attrStyles.barBg}>
          <View style={[attrStyles.barFill, { width: `${Math.max(value, 0)}%` as any }]} />
        </View>
      </View>
      {editing ? (
        <View style={{ width: 60 }}>
          <NumInput value={value} onChangeNumber={onChange} min={0} max={99} />
        </View>
      ) : (
        <Text style={attrStyles.value}>{value}</Text>
      )}
    </View>
  );
}

function StatTile({
  label, value, suffix, editing, onChange, step,
}: {
  label: string; value: number; suffix?: string;
  editing: boolean; onChange: (n: number) => void;
  step?: number;
}) {
  return (
    <View style={statStyles.tile}>
      {editing ? (
        <NumInput value={value} onChangeNumber={onChange} min={0} step={step} suffix={suffix} />
      ) : (
        <Text style={statStyles.value}>
          {value}
          {suffix ? <Text style={statStyles.suffix}>{suffix}</Text> : null}
        </Text>
      )}
      <Text style={statStyles.label}>{label}</Text>
    </View>
  );
}

function BadgeRow({ badge }: { badge: Badge }) {
  return (
    <View style={badgeStyles.row}>
      <View style={badgeStyles.iconWell}>
        <Text style={badgeStyles.icon}>{badge.icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={badgeStyles.name}>{badge.name}</Text>
        <Text style={badgeStyles.desc}>{badge.description}</Text>
      </View>
      <Text style={badgeStyles.date}>
        {new Date(badge.earnedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
      </Text>
    </View>
  );
}

function Fact({ label, value, editing, onChange, placeholder }: {
  label: string; value: string;
  editing?: boolean; onChange?: (s: string) => void; placeholder?: string;
}) {
  return (
    <View style={factStyles.row}>
      <Text style={factStyles.label}>{label}</Text>
      {editing && onChange ? (
        <TxtInput value={value} onChangeText={onChange} placeholder={placeholder} style={{ width: 160, textAlign: 'right' as any }} />
      ) : (
        <Text style={factStyles.value}>{value}</Text>
      )}
    </View>
  );
}

// ────────────────────────────────────────────────────────────────────────
// Main

export function WebPlayerProfile({ player, canView }: { player: Player; canView: boolean }) {
  const router = useRouter();
  const { team, currentUser, refreshAll } = useApp();

  const isStaff = currentUser?.role === 'admin'
    || currentUser?.role === 'coach'
    || currentUser?.role === 'head_coach';

  const [editing, setEditing] = useState(false);
  const [saving, setSaving]   = useState(false);
  const [draft, setDraft]     = useState<DraftState>(() => playerToDraft(player));
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // If the underlying player changes (refresh after save), reset draft when not editing
  useEffect(() => {
    if (!editing) setDraft(playerToDraft(player));
  }, [player, editing]);

  function startEditing() {
    setDraft(playerToDraft(player));
    setPhotoFile(null);
    setPhotoPreview(null);
    setError(null);
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setPhotoFile(null);
    setPhotoPreview(null);
    setError(null);
  }

  function handlePhotoPick(e: any) {
    const file: File | undefined = e.target?.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      let photoUrl = draft.photo_url;
      if (photoFile) {
        photoUrl = await uploadPlayerPhoto(photoFile, photoFile.name.replace(/\s+/g, '_'));
      }
      const firstName = draft.full_name.trim().split(/\s+/)[0] ?? draft.full_name;
      const { error: err } = await updatePlayer(player.id, {
        full_name:      draft.full_name.trim() || player.name,
        first_name:     firstName,
        jersey_number:  draft.jersey_number,
        position:       draft.position?.trim() || null,
        photo_url:      photoUrl,
        games_played:   draft.games_played,
        attendance_pct: draft.attendance_pct,
        goals:          draft.goals,
        assists:        draft.assists,
        effort_rating:  draft.effort_rating,
        points:         draft.points,
        attributes:     draft.attributes as unknown as Record<string, number>,
      });
      if (err) { setError(err); return; }
      setEditing(false);
      setPhotoFile(null);
      setPhotoPreview(null);
      await refreshAll();
    } catch (e: any) {
      setError(e.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  if (!canView) {
    return (
      <View>
        <View style={lockedStyles.card}>
          <Ionicons name="lock-closed-outline" size={28} color={LIGHT.inkDim} />
          <Text style={lockedStyles.title}>This profile is private</Text>
          <Text style={lockedStyles.body}>
            Player profiles are visible to coaches, admins, and the player's own parent.
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={({ hovered }: any) => [lockedStyles.btn, hovered && lockedStyles.btnHover]}
          >
            <Text style={lockedStyles.btnText}>Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Derive UI values from draft when editing, from player otherwise
  const displayed = editing ? draft : playerToDraft(player);
  const tier = getTier(displayed.points);
  const nextTier = TIERS.find((t) => t.minPoints > displayed.points);
  // Bar reflects cumulative progress across all tiers (0 → top tier's threshold),
  // so when a player IS at Gold, the fill reaches the Gold dot on the ladder.
  const topTierStart = TIERS[TIERS.length - 1].minPoints; // Elite = 400
  const tierProgress = Math.min(Math.max(displayed.points / topTierStart, 0), 1);
  const ovr = overallRating(displayed.attributes);
  const attributesUnassessed = !editing && ovr === 0;
  const photoToShow = photoPreview ?? displayed.photo_url;

  // Animated tier progress bar — smoothly grows from current value to new value
  // whenever points change (e.g., admin types a new value in edit mode).
  const tierAnim = useRef(new Animated.Value(0)).current;
  const tierPct = Math.round(tierProgress * 100);
  useEffect(() => {
    Animated.timing(tierAnim, {
      toValue: tierPct,
      duration: editing ? 240 : 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false, // animating width — can't use native driver
    }).start();
  }, [tierPct, editing, tierAnim]);
  const tierBarWidth = tierAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      {/* Top bar: back + edit / save / cancel */}
      <View style={topBarStyles.row}>
        <Pressable
          onPress={() => router.back()}
          style={({ hovered }: any) => [topBarStyles.back, hovered && topBarStyles.backHover]}
        >
          <Ionicons name="arrow-back" size={14} color={LIGHT.inkSoft} />
          <Text style={topBarStyles.backText}>Back to roster</Text>
        </Pressable>

        {isStaff ? (
          editing ? (
            <View style={topBarStyles.actions}>
              <Pressable
                onPress={cancel}
                disabled={saving}
                style={({ hovered }: any) => [topBarStyles.ghostBtn, hovered && topBarStyles.ghostBtnHover]}
              >
                <Text style={topBarStyles.ghostText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={save}
                disabled={saving}
                style={({ hovered }: any) => [
                  topBarStyles.primaryBtn,
                  hovered && topBarStyles.primaryHover,
                  saving && { opacity: 0.6 },
                ]}
              >
                <Ionicons name="checkmark" size={14} color="#fff" />
                <Text style={topBarStyles.primaryText}>{saving ? 'Saving…' : 'Save'}</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={startEditing}
              style={({ hovered }: any) => [topBarStyles.primaryBtn, hovered && topBarStyles.primaryHover]}
            >
              <Ionicons name="create-outline" size={14} color="#fff" />
              <Text style={topBarStyles.primaryText}>Edit Player</Text>
            </Pressable>
          )
        ) : null}
      </View>

      {error ? <Text style={topBarStyles.error}>{error}</Text> : null}

      {/* Identity card */}
      <View style={identityStyles.card}>
        <View style={identityStyles.photoWrap}>
          {photoToShow ? (
            <Image source={{ uri: photoToShow }} style={identityStyles.photoImg} />
          ) : (
            <Text style={identityStyles.initials}>{getInitials(displayed.full_name)}</Text>
          )}
          {editing && Platform.OS === 'web' ? (
            <View style={identityStyles.photoOverlay}>
              {/* @ts-ignore — raw HTML input is fine on RNW */}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoPick}
                style={{
                  position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer',
                } as any}
              />
              <Ionicons name="camera" size={16} color="#fff" />
              <Text style={identityStyles.photoOverlayText}>Replace</Text>
            </View>
          ) : null}
        </View>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={identityStyles.eyebrow}>PLAYER PROFILE</Text>
          {editing ? (
            <TxtInput
              value={draft.full_name}
              onChangeText={(s) => setDraft({ ...draft, full_name: s })}
              placeholder="Player name"
              style={inputStyles.bigName}
            />
          ) : (
            <Text style={identityStyles.name}>{displayed.full_name}</Text>
          )}
          <View style={identityStyles.chipRow}>
            <Pill label={team.name || 'No team'} tone="warn" />
            {editing ? (
              <>
                <View style={chipInputStyles.wrap}>
                  <Text style={chipInputStyles.prefix}>#</Text>
                  <TextInput
                    value={draft.jersey_number == null ? '' : String(draft.jersey_number)}
                    onChangeText={(t) => {
                      const n = parseInt(t.replace(/[^0-9]/g, ''), 10);
                      setDraft({ ...draft, jersey_number: Number.isNaN(n) ? null : n });
                    }}
                    keyboardType="number-pad"
                    placeholder="—"
                    placeholderTextColor={LIGHT.inkDim}
                    style={chipInputStyles.input}
                  />
                </View>
                <TextInput
                  value={draft.position ?? ''}
                  onChangeText={(s) => setDraft({ ...draft, position: s })}
                  placeholder="Position"
                  placeholderTextColor={LIGHT.inkDim}
                  style={chipInputStyles.posInput}
                />
              </>
            ) : (
              <>
                {displayed.jersey_number ? <Pill label={`#${displayed.jersey_number}`} tone="neutral" /> : null}
                {displayed.position ? <Pill label={displayed.position} tone="info" /> : null}
              </>
            )}
          </View>
        </View>

        <View style={identityStyles.rightBlock}>
          <View style={identityStyles.pointsCard}>
            {editing ? (
              <NumInput
                value={draft.points}
                onChangeNumber={(n) => setDraft({ ...draft, points: n })}
                min={0}
              />
            ) : (
              <Text style={identityStyles.pointsValue}>{displayed.points}</Text>
            )}
            <Text style={identityStyles.pointsLabel}>POINTS</Text>
          </View>
          <View style={[identityStyles.tierChip, { backgroundColor: `${tier.color}22`, borderColor: `${tier.color}66` }]}>
            <View style={[identityStyles.tierDot, { backgroundColor: tier.color }]} />
            <Text style={[identityStyles.tierText, { color: tier.color }]}>{tier.name}</Text>
          </View>
        </View>
      </View>

      {/* Quick stats */}
      <View style={statStyles.grid}>
        <StatTile label="Games"      value={displayed.games_played}  editing={editing} onChange={(n) => setDraft({ ...draft, games_played: n })} />
        <StatTile label="Goals"      value={displayed.goals}         editing={editing} onChange={(n) => setDraft({ ...draft, goals: n })} />
        <StatTile label="Assists"    value={displayed.assists}       editing={editing} onChange={(n) => setDraft({ ...draft, assists: n })} />
        <StatTile label="Attendance" value={displayed.attendance_pct} suffix="%"      editing={editing} onChange={(n) => setDraft({ ...draft, attendance_pct: Math.max(0, Math.min(100, n)) })} />
        <StatTile label="Effort"     value={displayed.effort_rating}  suffix=" / 10"  editing={editing} step={0.5} onChange={(n) => setDraft({ ...draft, effort_rating: Math.max(0, Math.min(10, n)) })} />
        <StatTile label="OVR"        value={ovr}                                         editing={false} onChange={() => {}} />
      </View>

      {/* Two-column body */}
      <View style={styles.twoCol}>
        <View style={styles.colMain}>
          <SectionCard title="Attributes" eyebrow="Scouting">
            {attributesUnassessed ? (
              <View style={emptyStyles.wrap}>
                <Ionicons name="analytics-outline" size={20} color={LIGHT.inkDim} />
                <Text style={emptyStyles.title}>Not yet assessed</Text>
                <Text style={emptyStyles.body}>
                  {isStaff
                    ? 'Click Edit Player to set this player\'s attributes.'
                    : 'Coaches will rate this player\'s attributes after a few sessions.'}
                </Text>
              </View>
            ) : (
              <View style={{ gap: 14 }}>
                {ATTR_KEYS.map((a) => (
                  <AttributeBar
                    key={a.key}
                    full={a.full}
                    short={a.short}
                    value={displayed.attributes[a.key]}
                    editing={editing}
                    onChange={(n) => setDraft({
                      ...draft,
                      attributes: { ...draft.attributes, [a.key]: Math.max(0, Math.min(99, n)) },
                    })}
                  />
                ))}
              </View>
            )}
          </SectionCard>

          {/* Tier */}
          <SectionCard title="Development Tier" eyebrow="Progress" style={{ marginTop: 22 }}>
            <View style={tierStyles.headRow}>
              <View>
                <Text style={tierStyles.tierLabel}>CURRENT</Text>
                <Text style={[tierStyles.tierName, { color: tier.color }]}>{tier.name}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={tierStyles.points}>
                  {displayed.points}<Text style={tierStyles.pointsUnit}> pts</Text>
                </Text>
                {nextTier ? (
                  <Text style={tierStyles.toNext}>
                    {Math.max(nextTier.minPoints - displayed.points, 0)} pts to {nextTier.name}
                  </Text>
                ) : (
                  <Text style={tierStyles.toNext}>Top tier reached</Text>
                )}
              </View>
            </View>

            <View style={tierStyles.barBg}>
              <Animated.View
                style={[
                  tierStyles.barFill,
                  { width: tierBarWidth as any, backgroundColor: tier.color },
                ]}
              />
            </View>

            <View style={tierStyles.ladder}>
              {TIERS.map((t) => {
                const reached = displayed.points >= t.minPoints;
                const isCurrent = t.name === tier.name;
                return (
                  <Pressable
                    key={t.name}
                    onPress={editing ? () => setDraft({ ...draft, points: t.minPoints }) : undefined}
                    style={tierStyles.step}
                  >
                    <View
                      style={[
                        tierStyles.stepDot,
                        reached && { backgroundColor: t.color, borderColor: t.color },
                        isCurrent && tierStyles.stepDotCurrent,
                      ]}
                    />
                    <Text
                      style={[
                        tierStyles.stepLabel,
                        reached && { color: LIGHT.ink },
                        isCurrent && { fontFamily: WEB_FONTS.bold },
                      ]}
                    >
                      {t.name}
                    </Text>
                    {editing ? <Text style={tierStyles.stepMin}>{t.minPoints}+</Text> : null}
                  </Pressable>
                );
              })}
            </View>

            {editing ? (
              <Text style={tierStyles.editHint}>Tip: click any tier above to jump points to its threshold.</Text>
            ) : null}
          </SectionCard>
        </View>

        <View style={styles.colSide}>
          <SectionCard title="Badges" eyebrow={`${player.badges.length} earned`} bodyPadding={false}>
            {player.badges.length === 0 ? (
              <View style={emptyStyles.wrap}>
                <Ionicons name="trophy-outline" size={20} color={LIGHT.inkDim} />
                <Text style={emptyStyles.title}>No badges yet</Text>
                <Text style={emptyStyles.body}>
                  Badges are awarded by coaches for milestones — first goal, perfect attendance, and more.
                </Text>
              </View>
            ) : (
              <View>
                {player.badges.map((b, i) => (
                  <View key={b.id} style={i < player.badges.length - 1 ? badgeStyles.divider : undefined}>
                    <BadgeRow badge={b} />
                  </View>
                ))}
              </View>
            )}
          </SectionCard>

          <SectionCard title="Quick Facts" eyebrow="Profile" style={{ marginTop: 22 }}>
            <View style={factStyles.list}>
              <Fact label="Team"     value={team.name || '—'} />
              <Fact
                label="Position"
                value={displayed.position ?? '—'}
                editing={editing}
                onChange={(s) => setDraft({ ...draft, position: s })}
                placeholder="e.g. Striker"
              />
              <Fact
                label="Jersey"
                value={displayed.jersey_number ? `#${displayed.jersey_number}` : '—'}
              />
              <Fact label="Tier" value={tier.name} />
            </View>
          </SectionCard>
        </View>
      </View>

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

// ────────────────────────────────────────────────────────────────────────
// Styles

const styles = StyleSheet.create({
  twoCol: { flexDirection: 'row', gap: 22, flexWrap: 'wrap', alignItems: 'flex-start' },
  colMain: { flex: 1, minWidth: 460 },
  colSide: { width: 360 },
});

const topBarStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 14, flexWrap: 'wrap', gap: 12,
  },
  back: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  backHover: { backgroundColor: 'rgba(13,27,46,0.05)' },
  backText: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkSoft },

  actions: { flexDirection: 'row', gap: 8 },
  primaryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: LIGHT.ink, paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: 10,
  },
  primaryHover: { backgroundColor: '#1a2d48' },
  primaryText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: '#fff' },

  ghostBtn: {
    paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10,
    backgroundColor: LIGHT.paper,
    borderWidth: 1, borderColor: LIGHT.hairline,
  },
  ghostBtnHover: { borderColor: LIGHT.ink },
  ghostText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },

  error: {
    fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.coralFg,
    marginBottom: 12,
    backgroundColor: LIGHT.coralBg,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10,
  },
});

const identityStyles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 24,
    backgroundColor: LIGHT.paper,
    borderRadius: 18,
    borderWidth: 1, borderColor: LIGHT.hairline,
    padding: 26,
    marginBottom: 22,
  },
  photoWrap: {
    width: 96, height: 96, borderRadius: 24,
    backgroundColor: 'rgba(212,168,83,0.10)',
    borderWidth: 1.5, borderColor: LIGHT.gold,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  photoImg: { width: 96, height: 96 },
  initials: { fontFamily: WEB_FONTS.heading, fontSize: 28, color: LIGHT.goldDeep, letterSpacing: -0.5 },
  photoOverlay: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    height: 28,
    backgroundColor: 'rgba(13,27,46,0.78)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  photoOverlayText: { fontFamily: WEB_FONTS.subheading, fontSize: 10, color: '#fff', letterSpacing: 0.3 },

  eyebrow: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10,
    letterSpacing: 0.8, color: LIGHT.goldDeep, textTransform: 'uppercase',
    marginBottom: 4,
  },
  name: {
    fontFamily: WEB_FONTS.heading, fontSize: 26,
    color: LIGHT.ink, letterSpacing: -0.4, lineHeight: 30,
  },
  chipRow: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap', alignItems: 'center' },

  rightBlock: { alignItems: 'flex-end', gap: 10 },
  pointsCard: {
    backgroundColor: LIGHT.ink,
    paddingHorizontal: 18, paddingVertical: 12,
    borderRadius: 14, alignItems: 'center', minWidth: 110,
  },
  pointsValue: {
    fontFamily: WEB_FONTS.heading, fontSize: 26, color: '#fff',
    lineHeight: 28, letterSpacing: -0.4,
  },
  pointsLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 9,
    letterSpacing: 1, color: 'rgba(255,255,255,0.55)',
    marginTop: 4, textTransform: 'uppercase',
  },
  tierChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    borderWidth: 1,
  },
  tierDot: { width: 6, height: 6, borderRadius: 3 },
  tierText: { fontFamily: WEB_FONTS.subheading, fontSize: 11, letterSpacing: 0.4 },
});

const inputStyles = StyleSheet.create({
  numWrap: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  numInput: {
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6,
    fontFamily: WEB_FONTS.heading, fontSize: 18, color: LIGHT.ink,
    minWidth: 60, textAlign: 'center' as any,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  suffix: {
    fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkMuted,
    marginLeft: 4,
  },
  textInput: {
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 6,
    fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.ink,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  bigName: {
    fontFamily: WEB_FONTS.heading, fontSize: 22, letterSpacing: -0.4,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 10,
    color: LIGHT.ink,
    minWidth: 220,
  },
});

const chipInputStyles = StyleSheet.create({
  wrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 999,
    paddingHorizontal: 10, paddingVertical: 4,
    gap: 2,
  },
  prefix: {
    fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkMuted,
  },
  input: {
    fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.ink,
    minWidth: 30, textAlign: 'center' as any,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  posInput: {
    fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.ink,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 999,
    paddingHorizontal: 12, paddingVertical: 4,
    minWidth: 110,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
});

const statStyles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: 14, marginBottom: 22, flexWrap: 'wrap' },
  tile: {
    flex: 1, minWidth: 130,
    backgroundColor: LIGHT.paper,
    borderRadius: 14,
    borderWidth: 1, borderColor: LIGHT.hairline,
    paddingVertical: 16, paddingHorizontal: 18,
  },
  value: {
    fontFamily: WEB_FONTS.heading, fontSize: 22,
    color: LIGHT.ink, letterSpacing: -0.4, lineHeight: 26,
  },
  suffix: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.inkMuted },
  label: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10,
    color: LIGHT.inkMuted, letterSpacing: 0.6, marginTop: 6,
    textTransform: 'uppercase',
  },
});

const attrStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  labelCol: { width: 110 },
  short: { fontFamily: WEB_FONTS.bold, fontSize: 12, color: LIGHT.ink, letterSpacing: 0.4 },
  full: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 2 },
  barWrap: { flex: 1 },
  barBg: { height: 8, backgroundColor: LIGHT.creamSoft, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, backgroundColor: LIGHT.goldDeep, borderRadius: 4 },
  value: { width: 36, textAlign: 'right' as any, fontFamily: WEB_FONTS.bold, fontSize: 14, color: LIGHT.ink },
});

const tierStyles = StyleSheet.create({
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 },
  tierLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.6,
    color: LIGHT.inkMuted, textTransform: 'uppercase', marginBottom: 2,
  },
  tierName: { fontFamily: WEB_FONTS.heading, fontSize: 22, letterSpacing: -0.4 },
  points: { fontFamily: WEB_FONTS.heading, fontSize: 22, color: LIGHT.ink, letterSpacing: -0.3 },
  pointsUnit: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.inkMuted },
  toNext: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 2 },

  barBg: { height: 8, backgroundColor: LIGHT.creamSoft, borderRadius: 4, overflow: 'hidden', marginBottom: 18 },
  barFill: { height: 8, borderRadius: 4 },

  ladder: { flexDirection: 'row', justifyContent: 'space-between' },
  step: { alignItems: 'center', gap: 4, paddingHorizontal: 4, paddingVertical: 4 },
  stepDot: {
    width: 10, height: 10, borderRadius: 5,
    borderWidth: 1.5, borderColor: LIGHT.inkDim,
    backgroundColor: 'transparent',
  },
  stepDotCurrent: { transform: [{ scale: 1.35 } as any] },
  stepLabel: { fontFamily: WEB_FONTS.body, fontSize: 10, color: LIGHT.inkMuted },
  stepMin: { fontFamily: WEB_FONTS.body, fontSize: 9, color: LIGHT.inkDim },
  editHint: {
    fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted,
    marginTop: 14, textAlign: 'center',
  },
});

const badgeStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingVertical: 14 },
  divider: { borderBottomWidth: 1, borderBottomColor: LIGHT.hairlineSoft },
  iconWell: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: LIGHT.goldBg,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(176,136,58,0.30)',
  },
  icon: { fontSize: 18 },
  name: { fontFamily: WEB_FONTS.bold, fontSize: 13, color: LIGHT.ink },
  desc: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 2 },
  date: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted },
});

const factStyles = StyleSheet.create({
  list: { gap: 0 },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 9,
  },
  label: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.inkMuted },
  value: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },
});

const emptyStyles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 6 },
  title: { fontFamily: WEB_FONTS.heading, fontSize: 14, color: LIGHT.ink, marginTop: 6 },
  body: {
    fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted,
    textAlign: 'center', maxWidth: 320, lineHeight: 17,
  },
});

const lockedStyles = StyleSheet.create({
  card: {
    alignItems: 'center', padding: 48, gap: 8,
    backgroundColor: LIGHT.paper,
    borderRadius: 18, borderWidth: 1, borderColor: LIGHT.hairline,
  },
  title: { fontFamily: WEB_FONTS.heading, fontSize: 18, color: LIGHT.ink, marginTop: 8 },
  body: {
    fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.inkMuted,
    textAlign: 'center', maxWidth: 380, lineHeight: 19, marginBottom: 12,
  },
  btn: { backgroundColor: LIGHT.ink, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  btnHover: { backgroundColor: '#1a2d48' },
  btnText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: '#fff' },
});
