import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS } from '@/constants/theme';

interface PlayerAvatarProps {
  size?: number;
  jerseyNumber?: number;
  isCoach?: boolean;
  isAdmin?: boolean;
  initials?: string;
}

export function PlayerAvatar({ size = 46, jerseyNumber, isCoach, isAdmin, initials }: PlayerAvatarProps) {
  const iconSize = size * 0.48;
  const fontSize = size * 0.3;

  if (isCoach || isAdmin) {
    return (
      <View style={[styles.base, { width: size, height: size, borderRadius: size / 2, borderColor: isAdmin ? COLORS.gold : COLORS.practice }]}>
        <Ionicons name={isAdmin ? 'shield' : 'megaphone'} size={iconSize} color={isAdmin ? COLORS.gold : COLORS.practice} />
      </View>
    );
  }

  if (initials) {
    return (
      <View style={[styles.base, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: size / 2 }]}>
      <Ionicons name="person" size={iconSize} color={COLORS.gold} />
      {jerseyNumber !== undefined && (
        <View style={[styles.numberBadge, { bottom: -2, right: -4 }]}>
          <Text style={[styles.numberText, { fontSize: Math.max(8, size * 0.18) }]}>
            {jerseyNumber}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: 'rgba(212,168,83,0.10)',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: FONTS.display,
    color: COLORS.gold,
    letterSpacing: 0.5,
  },
  numberBadge: {
    position: 'absolute',
    backgroundColor: COLORS.gold,
    borderRadius: 8,
    paddingHorizontal: 3,
    paddingVertical: 1,
    minWidth: 14,
    alignItems: 'center',
  },
  numberText: {
    fontFamily: FONTS.bodyBold,
    color: COLORS.navy,
    lineHeight: 12,
  },
});
