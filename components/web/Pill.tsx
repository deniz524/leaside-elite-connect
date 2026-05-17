import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';

export type PillTone = 'go' | 'warn' | 'skip' | 'info' | 'neutral';

const TONE_STYLE: Record<PillTone, { bg: string; text: string }> = {
  go:      { bg: LIGHT.pillGoBg,      text: LIGHT.pillGoText },
  warn:    { bg: LIGHT.pillWarnBg,    text: LIGHT.pillWarnText },
  skip:    { bg: LIGHT.pillSkipBg,    text: LIGHT.pillSkipText },
  info:    { bg: LIGHT.pillInfoBg,    text: LIGHT.pillInfoText },
  neutral: { bg: LIGHT.pillNeutralBg, text: LIGHT.pillNeutralText },
};

interface PillProps {
  label: string;
  tone?: PillTone;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  dot?: boolean;
}

export function Pill({ label, tone = 'neutral', icon, dot }: PillProps) {
  const t = TONE_STYLE[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      {dot ? <View style={[styles.dot, { backgroundColor: t.text }]} /> : null}
      {icon ? <Ionicons name={icon} size={11} color={t.text} /> : null}
      <Text style={[styles.label, { color: t.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  label: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 11,
    letterSpacing: 0.1,
  },
});
