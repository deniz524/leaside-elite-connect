import React from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS } from '@/constants/theme';
import { Player } from '@/types';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { useIsWebDesktop } from '@/hooks/useIsWebDesktop';
import { WebShell } from '@/components/web/WebShell';
import { WebRoster } from '@/components/web/WebRoster';

function RosterRow({ player, canView }: { player: Player; canView: boolean }) {
  const router = useRouter();

  const handlePress = () => {
    if (canView) router.push(`/player/${player.id}`);
  };

  return (
    <TouchableOpacity
      style={[styles.row, !canView && styles.rowLocked]}
      onPress={handlePress}
      activeOpacity={canView ? 0.8 : 1}
    >
      <View style={styles.rowLeft}>
        <View style={styles.photoWrapper}>
          {player.photo && canView
            ? <View style={styles.rosterPhoto}><Image source={{ uri: player.photo }} style={styles.rosterPhotoImg} /></View>
            : <PlayerAvatar size={46} jerseyNumber={canView ? player.jerseyNumber : undefined} />
          }
          {!canView && (
            <View style={styles.photoLock}>
              <Ionicons name="lock-closed" size={10} color={COLORS.textDim} />
            </View>
          )}
        </View>
        <View>
          <Text style={[styles.playerName, !canView && styles.playerNameLocked]}>
            {player.name}
          </Text>
          <View style={styles.badgeRow}>
            {player.badges.slice(0, 3).map((b) => (
              <Text key={b.id} style={styles.badgeIcon}>{b.icon}</Text>
            ))}
            {player.badges.length > 3 && (
              <Text style={styles.badgeMore}>+{player.badges.length - 3}</Text>
            )}
          </View>
        </View>
      </View>
      <View style={styles.rowRight}>
        <View style={styles.jerseyBadge}>
          <Text style={styles.jerseyNumber}>#{player.jerseyNumber}</Text>
        </View>
        {canView && <Ionicons name="chevron-forward" size={14} color={COLORS.gold} />}
      </View>
    </TouchableOpacity>
  );
}

export default function RosterScreen() {
  const { players, currentUser, team } = useApp();
  const isWebDesktop = useIsWebDesktop();
  const role = currentUser?.role;
  const myPlayerId = currentUser?.playerId;

  if (isWebDesktop) {
    return (
      <WebShell>
        <WebRoster />
      </WebShell>
    );
  }

  const canViewPlayer = (playerId: string) => {
    if (role === 'admin' || role === 'coach' || role === 'head_coach') return true;
    return playerId === myPlayerId;
  };

  const sorted = [...players].sort((a, b) => a.jerseyNumber - b.jerseyNumber);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerLabel}>TEAM ROSTER</Text>
          <Text style={styles.headerTeam}>{team.name}</Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{players.length}</Text>
          <Text style={styles.countLabel}>PLAYERS</Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={styles.listContainer}>
            {sorted.map((player) => (
              <RosterRow
                key={player.id}
                player={player}
                canView={canViewPlayer(player.id)}
              />
            ))}
          </View>
          {(role === 'parent') && (
            <View style={styles.privacyNote}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.gold} />
              <Text style={styles.privacyText}>
                Player profiles are private. You can only view your own child's profile.
              </Text>
            </View>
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
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerLabel: { fontFamily: FONTS.body, fontSize: 11, letterSpacing: 2, color: COLORS.gold },
  headerTeam: { fontFamily: FONTS.display, fontSize: 34, letterSpacing: 2, color: COLORS.white },
  countBadge: { alignItems: 'center' },
  countText: { fontFamily: FONTS.display, fontSize: 28, color: COLORS.gold, lineHeight: 28 },
  countLabel: { fontFamily: FONTS.body, fontSize: 9, color: COLORS.textMuted, letterSpacing: 1 },
  scroll: { flex: 1 },
  content: { padding: 16 },
  listContainer: {
    backgroundColor: COLORS.navyCard, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.cardBorder, overflow: 'hidden',
  },
  row: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 14, borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder,
  },
  rowLocked: { opacity: 0.55 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  photoWrapper: { position: 'relative' },
  rosterPhoto: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: COLORS.gold, overflow: 'hidden' },
  rosterPhotoImg: { width: 46, height: 46 },
  photoLock: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: COLORS.navyCard, borderRadius: 8,
    width: 16, height: 16, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.cardBorder,
  },
  playerName: { fontFamily: FONTS.bodyMedium, fontSize: 15, color: COLORS.white, marginBottom: 3 },
  playerNameLocked: { color: COLORS.textMuted },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  badgeIcon: { fontSize: 12 },
  badgeMore: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.textDim },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  jerseyBadge: {
    backgroundColor: 'rgba(212,168,83,0.12)', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: COLORS.border,
  },
  jerseyNumber: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.gold, letterSpacing: 0.5 },
  privacyNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    marginTop: 16, padding: 12,
    backgroundColor: 'rgba(212,168,83,0.06)', borderRadius: 10,
    borderWidth: 1, borderColor: COLORS.border,
  },
  privacyText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, flex: 1, lineHeight: 18 },
});
