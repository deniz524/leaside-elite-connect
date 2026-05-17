import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

export function PageHeader({ eyebrow, title, subtitle, right }: PageHeaderProps) {
  return (
    <View style={styles.wrap}>
      <View style={{ flex: 1, minWidth: 0 }}>
        {eyebrow ? (
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowDash} />
            <Text style={styles.eyebrow}>{eyebrow}</Text>
          </View>
        ) : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 24,
    paddingBottom: 22,
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: LIGHT.hairline,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  eyebrowDash: {
    width: 18, height: 1, backgroundColor: LIGHT.goldDeep,
  },
  eyebrow: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 11,
    letterSpacing: 0.6,
    color: LIGHT.goldDeep,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: WEB_FONTS.heading,
    fontSize: 28,
    letterSpacing: -0.4,
    color: LIGHT.ink,
    lineHeight: 34,
  },
  subtitle: {
    fontFamily: WEB_FONTS.body,
    fontSize: 13,
    color: LIGHT.inkMuted,
    marginTop: 6,
    lineHeight: 19,
    maxWidth: 560,
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
