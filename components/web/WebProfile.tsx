import React from 'react';
import {
  View, Text, StyleSheet, Pressable, Image, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';
import { PageHeader } from './PageHeader';
import { SectionCard } from './SectionCard';
import { Pill } from './Pill';

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function InfoRow({ icon, label, value, last }: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string; value: string; last?: boolean;
}) {
  return (
    <View style={[infoStyles.row, !last && infoStyles.rowBorder]}>
      <View style={infoStyles.iconWell}>
        <Ionicons name={icon} size={14} color={LIGHT.inkMuted} />
      </View>
      <Text style={infoStyles.label}>{label}</Text>
      <Text style={infoStyles.value}>{value}</Text>
    </View>
  );
}

export function WebProfile() {
  const { currentUser, getPlayerById, logout, team } = useApp();
  const router = useRouter();

  if (!currentUser) return null;

  const player = currentUser.playerId ? getPlayerById(currentUser.playerId) : null;
  const roleLabel = {
    parent: 'Parent', coach: 'Coach', head_coach: 'Head Coach', admin: 'Admin',
  }[currentUser.role];

  return (
    <View>
      <PageHeader
        eyebrow="Account"
        title="My Profile"
        subtitle="Manage your membership, child profiles, and account settings."
        right={
          <Pressable
            onPress={logout}
            style={({ hovered }: any) => [signOutStyles.btn, hovered && signOutStyles.btnHover]}
          >
            <Ionicons name="log-out-outline" size={14} color={LIGHT.coralFg} />
            <Text style={signOutStyles.text}>Sign Out</Text>
          </Pressable>
        }
      />

      <View style={styles.twoCol}>
        {/* IDENTITY CARD */}
        <View style={styles.colMain}>
          <View style={identityStyles.card}>
            <View style={identityStyles.topStripe} />
            <View style={identityStyles.body}>
              <View style={identityStyles.identityRow}>
                <View style={identityStyles.avatarWrap}>
                  <Text style={identityStyles.avatarInitials}>{getInitials(currentUser.name)}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Pill label={roleLabel.toUpperCase()} tone="warn" />
                  <Text style={identityStyles.name}>{currentUser.name}</Text>
                  <Text style={identityStyles.email}>{currentUser.email}</Text>
                </View>
              </View>

              <View style={identityStyles.statsRow}>
                <View style={identityStyles.statBlock}>
                  <Text style={identityStyles.statValue}>{team.name}</Text>
                  <Text style={identityStyles.statLabel}>TEAM</Text>
                </View>
                <View style={identityStyles.statDivider} />
                <View style={identityStyles.statBlock}>
                  <Text style={identityStyles.statValue}>2024–25</Text>
                  <Text style={identityStyles.statLabel}>SEASON</Text>
                </View>
                <View style={identityStyles.statDivider} />
                <View style={identityStyles.statBlock}>
                  <Text style={identityStyles.statValue}>Active</Text>
                  <Text style={identityStyles.statLabel}>STATUS</Text>
                </View>
              </View>
            </View>
          </View>

          {/* PLAYER LINKED */}
          {player ? (
            <Pressable
              onPress={() => router.push(`/player/${player.id}`)}
              style={({ hovered }: any) => [
                playerLinkStyles.card,
                hovered && playerLinkStyles.cardHover,
              ]}
            >
              <View style={playerLinkStyles.photoWrap}>
                {player.photo ? (
                  <Image source={{ uri: player.photo }} style={playerLinkStyles.photoImg} />
                ) : (
                  <Text style={playerLinkStyles.photoInitials}>{getInitials(player.name)}</Text>
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={playerLinkStyles.eyebrow}>LINKED PLAYER</Text>
                <Text style={playerLinkStyles.name}>{player.name}</Text>
                <View style={playerLinkStyles.metaRow}>
                  <Text style={playerLinkStyles.meta}>#{player.jerseyNumber}</Text>
                  <View style={playerLinkStyles.metaDot} />
                  <Text style={playerLinkStyles.meta}>{team.name}</Text>
                  <View style={playerLinkStyles.metaDot} />
                  <Text style={playerLinkStyles.meta}>{player.points} pts</Text>
                </View>
              </View>
              <View style={playerLinkStyles.cta}>
                <Text style={playerLinkStyles.ctaText}>View Profile</Text>
                <Ionicons name="arrow-forward" size={14} color={LIGHT.gold} />
              </View>
            </Pressable>
          ) : null}

          {/* INFO */}
          <SectionCard
            title="Account Details"
            eyebrow="Profile"
            style={{ marginTop: 24 }}
            bodyPadding={false}
          >
            <View style={{ paddingHorizontal: 22 }}>
              <InfoRow icon="mail-outline"     label="Email"        value={currentUser.email} />
              <InfoRow icon="person-outline"   label="Role"         value={roleLabel} />
              <InfoRow icon="shield-outline"   label="Club"         value="Leaside Elite SC" />
              <InfoRow icon="key-outline"      label="Invite Code"  value={currentUser.inviteCode} />
              <InfoRow icon="calendar-outline" label="Member Since" value="2024-09-01" last />
            </View>
          </SectionCard>
        </View>

        {/* RIGHT COLUMN */}
        <View style={styles.colSide}>
          {currentUser.role === 'admin' ? (
            <Pressable
              onPress={() => router.push('/admin')}
              style={({ hovered }: any) => [adminStyles.card, hovered && adminStyles.cardHover]}
            >
              <View style={adminStyles.iconWell}>
                <Ionicons name="shield-checkmark" size={20} color={LIGHT.gold} />
              </View>
              <Text style={adminStyles.title}>Admin Dashboard</Text>
              <Text style={adminStyles.desc}>
                Manage accounts, events, badges, sponsors and the content feed.
              </Text>
              <View style={adminStyles.cta}>
                <Text style={adminStyles.ctaText}>Open Admin Tools</Text>
                <Ionicons name="arrow-forward" size={13} color={LIGHT.gold} />
              </View>
            </Pressable>
          ) : null}

          <SectionCard
            title="Notifications"
            eyebrow="Preferences"
            style={currentUser.role === 'admin' ? { marginTop: 24 } : undefined}
            bodyPadding={false}
          >
            <View style={{ padding: 22, gap: 16 }}>
              <PrefRow label="Game day reminders"      enabled />
              <PrefRow label="Practice cancellations"  enabled />
              <PrefRow label="Coach messages"          enabled />
              <PrefRow label="Weekly content digest"   enabled={false} />
            </View>
          </SectionCard>
        </View>
      </View>
    </View>
  );
}

function PrefRow({ label, enabled }: { label: string; enabled: boolean }) {
  return (
    <View style={prefStyles.row}>
      <Text style={prefStyles.label}>{label}</Text>
      <View style={[prefStyles.switch, enabled && prefStyles.switchOn]}>
        <View style={[prefStyles.knob, enabled && prefStyles.knobOn]} />
      </View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────
const styles = StyleSheet.create({
  twoCol: { flexDirection: 'row', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' },
  colMain: { flex: 1, minWidth: 480 },
  colSide: { width: 360 },
});

const signOutStyles = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: LIGHT.paper,
    borderWidth: 1,
    borderColor: 'rgba(199,85,58,0.30)',
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 10,
  },
  btnHover: { backgroundColor: 'rgba(199,85,58,0.06)' },
  text: {
    fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.coralFg,
  },
});

const identityStyles = StyleSheet.create({
  card: {
    backgroundColor: LIGHT.ink,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(212,168,83,0.40)',
  },
  topStripe: { height: 4, backgroundColor: LIGHT.gold },
  body: { padding: 26 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  avatarWrap: {
    width: 72, height: 72, borderRadius: 18,
    backgroundColor: 'rgba(212,168,83,0.18)',
    borderWidth: 1.5, borderColor: LIGHT.gold,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: WEB_FONTS.heading, fontSize: 22, color: LIGHT.gold, letterSpacing: -0.4,
  },
  name: {
    fontFamily: WEB_FONTS.heading, fontSize: 22, color: '#fff', letterSpacing: -0.3, marginTop: 8,
  },
  email: {
    fontFamily: WEB_FONTS.body, fontSize: 13,
    color: 'rgba(255,255,255,0.55)', marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 12, paddingVertical: 16, marginTop: 22,
  },
  statBlock: { flex: 1, alignItems: 'center' },
  statValue: { fontFamily: WEB_FONTS.bold, fontSize: 13, color: '#fff' },
  statLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 9, letterSpacing: 0.6,
    color: 'rgba(255,255,255,0.45)', marginTop: 4, textTransform: 'uppercase',
  },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.06)' },
});

const playerLinkStyles = StyleSheet.create({
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 16,
    backgroundColor: LIGHT.paper,
    borderRadius: 16,
    borderWidth: 1, borderColor: LIGHT.hairline,
    padding: 18,
    marginTop: 18,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '180ms' } as any) : null),
  },
  cardHover: {
    borderColor: LIGHT.goldDeep,
    transform: [{ translateY: -2 } as any],
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 10px 22px -18px rgba(13,27,46,0.18)' } as any) : null),
  },
  photoWrap: {
    width: 56, height: 56, borderRadius: 14,
    backgroundColor: 'rgba(212,168,83,0.10)',
    borderWidth: 1.5, borderColor: LIGHT.gold,
    overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  photoImg: { width: 56, height: 56 },
  photoInitials: { fontFamily: WEB_FONTS.heading, fontSize: 16, color: LIGHT.goldDeep, letterSpacing: -0.3 },
  eyebrow: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.6, color: LIGHT.goldDeep, textTransform: 'uppercase',
  },
  name: {
    fontFamily: WEB_FONTS.heading, fontSize: 16, color: LIGHT.ink, letterSpacing: -0.2, marginTop: 2,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  meta: { fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted },
  metaDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: LIGHT.inkDim },
  cta: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
    backgroundColor: 'rgba(212,168,83,0.12)',
  },
  ctaText: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.goldDeep },
});

const infoStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: LIGHT.hairlineSoft },
  iconWell: {
    width: 30, height: 30, borderRadius: 9,
    backgroundColor: LIGHT.creamSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  label: { flex: 1, fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.inkSoft },
  value: { fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.ink },
});

const adminStyles = StyleSheet.create({
  card: {
    backgroundColor: LIGHT.ink,
    borderRadius: 18,
    borderWidth: 1, borderColor: 'rgba(212,168,83,0.40)',
    padding: 22,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '180ms' } as any) : null),
  },
  cardHover: {
    transform: [{ translateY: -2 } as any],
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 14px 28px -20px rgba(13,27,46,0.40)' } as any) : null),
  },
  iconWell: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: 'rgba(212,168,83,0.16)',
    borderWidth: 1, borderColor: 'rgba(212,168,83,0.35)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: WEB_FONTS.heading, fontSize: 17, color: '#fff', letterSpacing: -0.2,
  },
  desc: {
    fontFamily: WEB_FONTS.body, fontSize: 13,
    color: 'rgba(255,255,255,0.6)', marginTop: 6, lineHeight: 19,
  },
  cta: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(212,168,83,0.12)',
    alignSelf: 'flex-start',
    marginTop: 16,
  },
  ctaText: { fontFamily: WEB_FONTS.subheading, fontSize: 12, color: LIGHT.gold },
});

const prefStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.ink },
  switch: {
    width: 34, height: 20, borderRadius: 10,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
    padding: 2,
  },
  switchOn: { backgroundColor: LIGHT.emeraldFg, borderColor: LIGHT.emeraldFg },
  knob: { width: 14, height: 14, borderRadius: 7, backgroundColor: LIGHT.inkDim },
  knobOn: { backgroundColor: '#fff', transform: [{ translateX: 14 } as any] },
});
