import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';

type Tone = 'blue' | 'emerald' | 'gold' | 'coral' | 'plum';

const TONE: Record<Tone, { bg: string; fg: string }> = {
  blue:    { bg: LIGHT.blueBg,    fg: LIGHT.blueFg    },
  emerald: { bg: LIGHT.emeraldBg, fg: LIGHT.emeraldFg },
  gold:    { bg: LIGHT.goldBg,    fg: LIGHT.goldFg    },
  coral:   { bg: LIGHT.coralBg,   fg: LIGHT.coralFg   },
  plum:    { bg: LIGHT.plumBg,    fg: LIGHT.plumFg    },
};

interface StatCardProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string | number;
  caption?: string;
  tone?: Tone;
  delta?: { value: string; direction: 'up' | 'down' | 'flat' };
  onPress?: () => void;
}

export function StatCard({ icon, label, value, caption, tone = 'blue', delta, onPress }: StatCardProps) {
  const tones = TONE[tone];
  const Wrapper: any = onPress ? Pressable : View;
  return (
    <Wrapper
      onPress={onPress}
      style={({ hovered }: any) => [
        styles.card,
        onPress && hovered && styles.cardHover,
      ]}
    >
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{label}</Text>
        </View>
        <View style={[styles.iconWell, { backgroundColor: tones.bg }]}>
          <Ionicons name={icon} size={20} color={tones.fg} />
        </View>
      </View>

      <Text style={styles.value}>{value}</Text>

      <View style={styles.metaRow}>
        {delta ? (
          <View style={[
            styles.delta,
            delta.direction === 'up'   && { backgroundColor: LIGHT.pillGoBg },
            delta.direction === 'down' && { backgroundColor: LIGHT.pillSkipBg },
            delta.direction === 'flat' && { backgroundColor: LIGHT.pillNeutralBg },
          ]}>
            <Ionicons
              name={delta.direction === 'up' ? 'arrow-up' : delta.direction === 'down' ? 'arrow-down' : 'remove'}
              size={10}
              color={
                delta.direction === 'up'   ? LIGHT.pillGoText :
                delta.direction === 'down' ? LIGHT.pillSkipText :
                                             LIGHT.pillNeutralText
              }
            />
            <Text style={[
              styles.deltaText,
              { color:
                  delta.direction === 'up'   ? LIGHT.pillGoText :
                  delta.direction === 'down' ? LIGHT.pillSkipText :
                                               LIGHT.pillNeutralText },
            ]}>
              {delta.value}
            </Text>
          </View>
        ) : null}
        {caption ? <Text style={styles.caption}>{caption}</Text> : null}
      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 220,
    backgroundColor: LIGHT.paper,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: LIGHT.hairline,
    paddingVertical: 22,
    paddingHorizontal: 22,
    ...(Platform.OS === 'web'
      ? ({ transitionDuration: '180ms', transitionProperty: 'transform, border-color, box-shadow' } as any)
      : null),
  },
  cardHover: {
    borderColor: LIGHT.goldDeep,
    transform: [{ translateY: -2 } as any],
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 12px 24px -16px rgba(13,27,46,0.18)' } as any)
      : null),
  },

  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 12,
    color: LIGHT.inkMuted,
    letterSpacing: 0.2,
  },
  iconWell: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },

  value: {
    fontFamily: WEB_FONTS.heading,
    fontSize: 30,
    color: LIGHT.ink,
    letterSpacing: -0.6,
    lineHeight: 36,
  },

  metaRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  delta: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 999,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  deltaText: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 11,
    letterSpacing: 0.1,
  },
  caption: {
    fontFamily: WEB_FONTS.body,
    fontSize: 12,
    color: LIGHT.inkMuted,
  },
});
