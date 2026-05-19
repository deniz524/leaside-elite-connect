import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Dimensions, FlatList, Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS, TIERS } from '@/constants/theme';
import { Badge, FifaAttributes } from '@/types';
import { useIsWebDesktop } from '@/hooks/useIsWebDesktop';
import { WebShell } from '@/components/web/WebShell';
import { WebPlayerProfile } from '@/components/web/WebPlayerProfile';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 40 - 12) / 2;

// ─── Tier helpers ────────────────────────────────────────────────────────────

function getTier(points: number) {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (points >= TIERS[i].minPoints) return TIERS[i];
  }
  return TIERS[0];
}

function getTierProgress(points: number) {
  const tier = getTier(points);
  if (tier.maxPoints === Infinity) return 1;
  return Math.min((points - tier.minPoints) / (tier.maxPoints - tier.minPoints + 1), 1);
}

// ─── FIFA attribute color ─────────────────────────────────────────────────────

function attrColor(val: number): string {
  if (val >= 83) return '#43E97B';   // elite green
  if (val >= 72) return '#D4A853';   // gold
  if (val >= 60) return '#78B0FF';   // steel blue
  return 'rgba(255,255,255,0.45)';   // dim white
}

function overallRating(a: FifaAttributes): number {
  return Math.round((a.pac + a.sho + a.pas + a.dri + a.def + a.phy) / 6);
}

// ─── FIFA Attribute Block ─────────────────────────────────────────────────────

function AttrBlock({ label, value }: { label: string; value: number }) {
  const color = attrColor(value);
  return (
    <View style={styles.attrBlock}>
      <Text style={[styles.attrValue, { color }]}>{value}</Text>
      <Text style={styles.attrLabel}>{label}</Text>
      <View style={styles.attrBar}>
        <View style={[styles.attrBarFill, { width: `${value}%` as any, backgroundColor: color }]} />
      </View>
    </View>
  );
}

// ─── Performance stat card ────────────────────────────────────────────────────

function PerfCard({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <View style={styles.perfCard}>
      <Text style={styles.perfValue}>
        {value}
        {unit && <Text style={styles.perfUnit}>{unit}</Text>}
      </Text>
      <Text style={styles.perfLabel}>{label}</Text>
    </View>
  );
}

// ─── Badge card ───────────────────────────────────────────────────────────────

function BadgeCard({ badge }: { badge: Badge }) {
  return (
    <View style={styles.badgeCard}>
      <View style={styles.badgeIconRing}>
        <Text style={styles.badgeEmoji}>{badge.icon}</Text>
      </View>
      <Text style={styles.badgeName}>{badge.name}</Text>
      <Text style={styles.badgeDesc} numberOfLines={2}>{badge.description}</Text>
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function PlayerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { getPlayerById, currentUser, team } = useApp();
  const isWebDesktop = useIsWebDesktop();
  const player = getPlayerById(id ?? '');

  if (!player) {
    if (isWebDesktop) {
      return (
        <WebShell>
          <Text style={{ padding: 24, fontFamily: FONTS.body, color: COLORS.navy }}>
            Player not found.
          </Text>
        </WebShell>
      );
    }
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.errorText}>Player not found.</Text>
      </SafeAreaView>
    );
  }

  const canView =
    currentUser?.role === 'admin' ||
    currentUser?.role === 'coach' ||
    currentUser?.role === 'head_coach' ||
    player.parentId === currentUser?.id;

  if (isWebDesktop) {
    return (
      <WebShell>
        <WebPlayerProfile player={player} canView={canView} />
      </WebShell>
    );
  }

  if (!canView) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.errorText}>You don't have permission to view this profile.</Text>
      </SafeAreaView>
    );
  }

  const tier = getTier(player.points);
  const nextTier = TIERS.find((t) => t.minPoints > player.points);
  const progress = getTierProgress(player.points);
  const ovr = overallRating(player.attributes);
  const ovrColor = attrColor(ovr);

  return (
    <View style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false} bounces>

        {/* ── HERO: Icon silhouette on gradient ── */}
        <LinearGradient
          colors={[COLORS.navyDeep, COLORS.navyMid, '#122a44']}
          start={{ x: 0.2, y: 0 }}
          end={{ x: 0.8, y: 1 }}
          style={styles.hero}
        >
          {/* Decorative rings */}
          <View style={styles.heroRing1} />
          <View style={styles.heroRing2} />

          {/* Back button */}
          <SafeAreaView edges={['top']} style={styles.backArea}>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </SafeAreaView>

          {/* OVR pill */}
          <View style={[styles.ovrPill, { borderColor: ovrColor }]}>
            <Text style={[styles.ovrNum, { color: ovrColor }]}>{ovr}</Text>
            <Text style={styles.ovrLabel}>OVR</Text>
          </View>

          {/* Player photo or silhouette */}
          {player.photo ? (
            <View style={styles.playerPhotoRing}>
              <Image source={{ uri: player.photo }} style={styles.playerPhoto} resizeMode="cover" />
            </View>
          ) : (
            <View style={styles.silhouetteRing}>
              <Ionicons name="person" size={80} color={COLORS.gold} style={styles.silhouetteIcon} />
            </View>
          )}

          {/* Name + meta */}
          <Text style={styles.heroName}>{player.name.toUpperCase()}</Text>
          <View style={styles.heroMetaRow}>
            <View style={styles.heroChip}>
              <Ionicons name="shield" size={11} color={COLORS.gold} />
              <Text style={styles.heroChipText}>{team.name}</Text>
            </View>
            <View style={[styles.heroChip, styles.heroChipGold]}>
              <Text style={styles.heroChipTextDark}>#{player.jerseyNumber}</Text>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.content}>

          {/* ── FIFA ATTRIBUTES ── */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>ATTRIBUTES</Text>
          </View>

          <View style={styles.attrCard}>
            {/* Left column */}
            <View style={styles.attrColumn}>
              <AttrBlock label="PAC" value={player.attributes.pac} />
              <AttrBlock label="SHO" value={player.attributes.sho} />
              <AttrBlock label="PAS" value={player.attributes.pas} />
            </View>

            {/* Centre divider with overall */}
            <View style={styles.attrDivider}>
              <View style={styles.attrDividerLine} />
              <View style={[styles.attrOvrCircle, { borderColor: ovrColor }]}>
                <Text style={[styles.attrOvrNum, { color: ovrColor }]}>{ovr}</Text>
                <Text style={styles.attrOvrLabel}>OVR</Text>
              </View>
              <View style={styles.attrDividerLine} />
            </View>

            {/* Right column */}
            <View style={styles.attrColumn}>
              <AttrBlock label="DRI" value={player.attributes.dri} />
              <AttrBlock label="DEF" value={player.attributes.def} />
              <AttrBlock label="PHY" value={player.attributes.phy} />
            </View>
          </View>

          {/* ── PERFORMANCE ── */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>PERFORMANCE</Text>
          </View>
          <View style={styles.perfGrid}>
            <PerfCard label="GAMES"      value={player.stats.gamesPlayed} />
            <PerfCard label="ATTENDANCE" value={player.stats.attendance} unit="%" />
            <PerfCard label="GOALS"      value={player.stats.goals} />
            <PerfCard label="ASSISTS"    value={player.stats.assists} />
            <PerfCard label="EFFORT"     value={player.stats.effortRating} unit="/10" />
            <PerfCard label="SKILLS"     value={player.stats.skillsAssessed} />
          </View>

          {/* ── BADGES ── */}
          {player.badges.length > 0 && (
            <>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionAccent} />
                <Text style={styles.sectionTitle}>BADGES</Text>
                <View style={styles.badgeCountPill}>
                  <Text style={styles.badgeCountText}>{player.badges.length}</Text>
                </View>
              </View>
              <FlatList
                data={player.badges}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(b) => b.id}
                renderItem={({ item }) => <BadgeCard badge={item} />}
                contentContainerStyle={styles.badgesList}
              />
            </>
          )}

          {/* ── TIER PROGRESS ── */}
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>DEVELOPMENT TIER</Text>
          </View>
          <View style={styles.tierCard}>
            <View style={styles.tierTopRow}>
              <View>
                <Text style={styles.tierCurrentLabel}>CURRENT TIER</Text>
                <Text style={[styles.tierName, { color: tier.color }]}>{tier.name.toUpperCase()}</Text>
              </View>
              <View style={styles.tierPointsBadge}>
                <Text style={styles.tierPoints}>{player.points}</Text>
                <Text style={styles.tierPointsLabel}>PTS</Text>
              </View>
            </View>

            <View style={styles.tierBarBg}>
              <LinearGradient
                colors={[COLORS.goldDark, COLORS.gold, COLORS.goldLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.tierBarFill, { width: `${Math.round(progress * 100)}%` as any }]}
              />
            </View>

            {nextTier ? (
              <View style={styles.tierBarLabels}>
                <Text style={styles.tierBarLabel}>{tier.name}</Text>
                <Text style={styles.tierBarPct}>{Math.round(progress * 100)}% → {nextTier.name}</Text>
                <Text style={styles.tierBarLabel}>{nextTier.name}</Text>
              </View>
            ) : (
              <Text style={styles.tierMax}>ELITE TIER REACHED 🏆</Text>
            )}

            <View style={styles.tierLadder}>
              {TIERS.map((t) => (
                <View key={t.name} style={styles.tierStep}>
                  <View style={[styles.tierDot, player.points >= t.minPoints && { backgroundColor: t.color, borderColor: t.color }]} />
                  <Text style={[styles.tierStepLabel, player.points >= t.minPoints && { color: COLORS.white }]}>
                    {t.name.slice(0, 3).toUpperCase()}
                  </Text>
                </View>
              ))}
            </View>
          </View>

        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  errorText: { color: COLORS.white, textAlign: 'center', marginTop: 40, fontFamily: FONTS.body },

  // Hero
  hero: {
    alignItems: 'center',
    paddingBottom: 32,
    paddingTop: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  heroRing1: {
    position: 'absolute', top: -60, right: -60,
    width: 220, height: 220, borderRadius: 110,
    borderWidth: 1, borderColor: 'rgba(212,168,83,0.10)',
  },
  heroRing2: {
    position: 'absolute', bottom: -40, left: -80,
    width: 240, height: 240, borderRadius: 120,
    borderWidth: 1, borderColor: 'rgba(212,168,83,0.07)',
  },
  backArea: { alignSelf: 'stretch' },
  backBtn: {
    margin: 16, width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(9,22,40,0.6)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.cardBorder,
  },
  ovrPill: {
    position: 'absolute', top: 60, right: 24,
    borderWidth: 1.5, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 4, alignItems: 'center',
    backgroundColor: 'rgba(9,22,40,0.6)',
  },
  ovrNum: { fontFamily: FONTS.display, fontSize: 24, lineHeight: 24 },
  ovrLabel: { fontFamily: FONTS.body, fontSize: 8, color: COLORS.textMuted, letterSpacing: 1 },

  silhouetteRing: {
    width: 120, height: 120, borderRadius: 60,
    borderWidth: 2, borderColor: COLORS.gold,
    backgroundColor: 'rgba(212,168,83,0.08)',
    alignItems: 'center', justifyContent: 'center',
    marginTop: 8, marginBottom: 20,
  },
  silhouetteIcon: { opacity: 0.9 },
  playerPhotoRing: {
    width: 130, height: 130, borderRadius: 65,
    borderWidth: 2.5, borderColor: COLORS.gold,
    overflow: 'hidden', marginTop: 8, marginBottom: 20,
  },
  playerPhoto: { width: '100%', height: '100%' },

  heroName: {
    fontFamily: FONTS.display, fontSize: 36, letterSpacing: 3,
    color: COLORS.white, textAlign: 'center',
  },
  heroMetaRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  heroChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(212,168,83,0.12)', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1, borderColor: COLORS.border,
  },
  heroChipGold: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  heroChipText: { fontFamily: FONTS.bodyMedium, fontSize: 11, color: COLORS.gold },
  heroChipTextDark: { fontFamily: FONTS.display, fontSize: 14, color: COLORS.navy },

  // Shared section header
  content: { paddingHorizontal: 20, paddingBottom: 48 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 28, marginBottom: 14 },
  sectionAccent: { width: 3, height: 20, backgroundColor: COLORS.gold, borderRadius: 2 },
  sectionTitle: { fontFamily: FONTS.display, fontSize: 20, letterSpacing: 2, color: COLORS.white },

  // ── FIFA Attributes ──
  attrCard: {
    backgroundColor: COLORS.navyCard, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.border,
    flexDirection: 'row', padding: 20, alignItems: 'center',
  },
  attrColumn: { flex: 1, gap: 18 },
  attrBlock: { alignItems: 'center' },
  attrValue: { fontFamily: FONTS.display, fontSize: 32, lineHeight: 32 },
  attrLabel: { fontFamily: FONTS.bodyBold, fontSize: 10, color: COLORS.textMuted, letterSpacing: 1.5, marginTop: 2 },
  attrBar: {
    width: '100%', height: 3, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 2, overflow: 'hidden', marginTop: 5,
  },
  attrBarFill: { height: '100%', borderRadius: 2 },

  attrDivider: { alignItems: 'center', width: 64, gap: 8 },
  attrDividerLine: { flex: 1, width: 1, backgroundColor: COLORS.cardBorder },
  attrOvrCircle: {
    width: 52, height: 52, borderRadius: 26,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(9,22,40,0.6)',
  },
  attrOvrNum: { fontFamily: FONTS.display, fontSize: 20, lineHeight: 20 },
  attrOvrLabel: { fontFamily: FONTS.body, fontSize: 7, color: COLORS.textMuted, letterSpacing: 1 },

  // ── Performance grid ──
  perfGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  perfCard: {
    width: CARD_WIDTH, backgroundColor: COLORS.navyCard,
    borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: COLORS.cardBorder,
    alignItems: 'center',
  },
  perfValue: { fontFamily: FONTS.display, fontSize: 34, color: COLORS.gold, lineHeight: 34 },
  perfUnit: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.textMuted },
  perfLabel: { fontFamily: FONTS.bodyMedium, fontSize: 9, letterSpacing: 1, color: COLORS.textMuted, marginTop: 6, textAlign: 'center' },

  // ── Badges ──
  badgesList: { paddingBottom: 4, gap: 12 },
  badgeCard: {
    width: 130, backgroundColor: COLORS.navyCard,
    borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center',
  },
  badgeIconRing: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: 'rgba(212,168,83,0.10)',
    borderWidth: 1.5, borderColor: COLORS.gold,
    alignItems: 'center', justifyContent: 'center', marginBottom: 10,
  },
  badgeEmoji: { fontSize: 24 },
  badgeName: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.white, textAlign: 'center' },
  badgeDesc: { fontFamily: FONTS.body, fontSize: 9, color: COLORS.textDim, textAlign: 'center', marginTop: 4, lineHeight: 13 },
  badgeCountPill: {
    backgroundColor: 'rgba(212,168,83,0.15)', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 2, marginLeft: 4,
    borderWidth: 1, borderColor: COLORS.border,
  },
  badgeCountText: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.gold },

  // ── Tier ──
  tierCard: {
    backgroundColor: COLORS.navyCard, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.border, padding: 20,
  },
  tierTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  tierCurrentLabel: { fontFamily: FONTS.body, fontSize: 9, letterSpacing: 2, color: COLORS.textMuted, marginBottom: 4 },
  tierName: { fontFamily: FONTS.display, fontSize: 34, letterSpacing: 2 },
  tierPointsBadge: { alignItems: 'center' },
  tierPoints: { fontFamily: FONTS.display, fontSize: 30, color: COLORS.gold, lineHeight: 30 },
  tierPointsLabel: { fontFamily: FONTS.body, fontSize: 9, color: COLORS.textMuted, letterSpacing: 1 },
  tierBarBg: { height: 10, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 5, overflow: 'hidden', marginBottom: 8 },
  tierBarFill: { height: '100%', borderRadius: 5 },
  tierBarLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  tierBarLabel: { fontFamily: FONTS.bodyMedium, fontSize: 10, color: COLORS.textMuted },
  tierBarPct: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.gold },
  tierMax: { fontFamily: FONTS.bodyBold, fontSize: 13, color: COLORS.gold, textAlign: 'center', marginBottom: 16 },
  tierLadder: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  tierStep: { alignItems: 'center', gap: 4 },
  tierDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: COLORS.textDim },
  tierStepLabel: { fontFamily: FONTS.body, fontSize: 8, color: COLORS.textDim, letterSpacing: 0.3 },
});
