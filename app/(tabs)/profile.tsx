import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS } from '@/constants/theme';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { useIsWebDesktop } from '@/hooks/useIsWebDesktop';
import { WebShell } from '@/components/web/WebShell';
import { WebProfile } from '@/components/web/WebProfile';

export default function ProfileTab() {
  const { currentUser, getPlayerById, logout, team } = useApp();
  const router = useRouter();
  const isWebDesktop = useIsWebDesktop();
  const player = currentUser?.playerId ? getPlayerById(currentUser.playerId) : null;

  if (!currentUser) return null;

  if (isWebDesktop) {
    return (
      <WebShell>
        <WebProfile />
      </WebShell>
    );
  }

  const roleLabel = {
    parent: 'PARENT',
    coach: 'COACH',
    head_coach: 'HEAD COACH',
    admin: 'ADMIN',
  }[currentUser.role];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerLabel}>MY PROFILE</Text>
      </View>

      <LinearGradient
        colors={[COLORS.navyDeep, COLORS.navy]}
        style={styles.profileHero}
      >
        <PlayerAvatar
          size={90}
          isCoach={currentUser.role === 'coach' || currentUser.role === 'head_coach'}
          isAdmin={currentUser.role === 'admin'}
          initials={currentUser.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
        />
        <Text style={styles.userName}>{currentUser.name.toUpperCase()}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleBadgeText}>{roleLabel}</Text>
        </View>
        <Text style={styles.teamName}>{team.name}</Text>
      </LinearGradient>

      <View style={styles.content}>
        {player && (
          <TouchableOpacity
            style={styles.playerCard}
            onPress={() => router.push(`/player/${player.id}`)}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={[COLORS.navyCard, '#1a2d48']}
              style={styles.playerCardGrad}
            >
              <View style={styles.playerCardLeft}>
                <PlayerAvatar size={52} jerseyNumber={player.jerseyNumber} />
                <View>
                  <Text style={styles.playerCardTitle}>MY PLAYER</Text>
                  <Text style={styles.playerCardName}>{player.name}</Text>
                  <Text style={styles.playerCardSub}>{team.name} · #{player.jerseyNumber}</Text>
                </View>
              </View>
              <View style={styles.playerCardRight}>
                <Text style={styles.playerCardStar}>⭐</Text>
                <Ionicons name="chevron-forward" size={18} color={COLORS.gold} />
              </View>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {(currentUser.role === 'admin') && (
          <TouchableOpacity
            style={styles.adminCard}
            onPress={() => router.push('/admin/' as any)}
            activeOpacity={0.85}
          >
            <Ionicons name="settings" size={20} color={COLORS.gold} />
            <Text style={styles.adminCardText}>ADMIN DASHBOARD</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.gold} />
          </TouchableOpacity>
        )}

        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={16} color={COLORS.textMuted} />
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{currentUser.email}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Ionicons name="person-outline" size={16} color={COLORS.textMuted} />
            <Text style={styles.infoLabel}>Role</Text>
            <Text style={styles.infoValue}>{roleLabel}</Text>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoRow}>
            <Ionicons name="shield-outline" size={16} color={COLORS.textMuted} />
            <Text style={styles.infoLabel}>Club</Text>
            <Text style={styles.infoValue}>Leaside Elite SC</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.logoutText}>SIGN OUT</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  header: {
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4,
    borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder,
  },
  headerLabel: { fontFamily: FONTS.body, fontSize: 11, letterSpacing: 2, color: COLORS.gold, paddingBottom: 16 },

  profileHero: { alignItems: 'center', paddingVertical: 32, paddingHorizontal: 20 },
  avatarRing: {
    width: 90, height: 90, borderRadius: 45,
    borderWidth: 2.5, borderColor: COLORS.gold, overflow: 'hidden', marginBottom: 16,
  },
  avatar: { width: 90, height: 90 },
  userName: { fontFamily: FONTS.display, fontSize: 30, letterSpacing: 2, color: COLORS.white, marginBottom: 8 },
  roleBadge: {
    backgroundColor: 'rgba(212,168,83,0.15)', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 4, marginBottom: 6,
    borderWidth: 1, borderColor: COLORS.border,
  },
  roleBadgeText: { fontFamily: FONTS.bodyBold, fontSize: 11, color: COLORS.gold, letterSpacing: 1.5 },
  teamName: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted },

  content: { flex: 1, padding: 20, gap: 14 },

  playerCard: {
    borderRadius: 14, overflow: 'hidden',
    borderWidth: 1.5, borderColor: COLORS.gold,
  },
  playerCardGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  playerCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  playerCardTitle: { fontFamily: FONTS.body, fontSize: 9, letterSpacing: 2, color: COLORS.gold, marginBottom: 2 },
  playerCardName: { fontFamily: FONTS.display, fontSize: 20, letterSpacing: 1, color: COLORS.white },
  playerCardSub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },
  playerCardRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  playerCardStar: { fontSize: 18 },

  adminCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16,
    backgroundColor: COLORS.navyCard, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.border,
  },
  adminCardText: { flex: 1, fontFamily: FONTS.display, fontSize: 18, letterSpacing: 1.5, color: COLORS.gold },

  infoCard: {
    backgroundColor: COLORS.navyCard, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.cardBorder, overflow: 'hidden',
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  infoDivider: { height: 1, backgroundColor: COLORS.cardBorder, marginHorizontal: 14 },
  infoLabel: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.textMuted, flex: 1 },
  infoValue: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.white },

  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    padding: 16, borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(229,62,62,0.3)',
    backgroundColor: 'rgba(229,62,62,0.05)',
  },
  logoutText: { fontFamily: FONTS.display, fontSize: 16, letterSpacing: 2, color: COLORS.danger },
});
