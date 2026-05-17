import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';

interface SectionCardProps {
  title: string;
  eyebrow?: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
  bodyPadding?: boolean;
  style?: any;
}

export function SectionCard({
  title, eyebrow, actionLabel, onAction, children, bodyPadding = true, style,
}: SectionCardProps) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.header}>
        <View style={{ flex: 1, minWidth: 0 }}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={styles.title}>{title}</Text>
        </View>
        {actionLabel ? (
          <Pressable
            onPress={onAction}
            style={({ hovered }: any) => [styles.actionBtn, hovered && styles.actionBtnHover]}
          >
            <Text style={styles.actionText}>{actionLabel}</Text>
            <Ionicons name="arrow-forward" size={13} color={LIGHT.goldDeep} />
          </Pressable>
        ) : null}
      </View>

      <View style={bodyPadding ? styles.body : undefined}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: LIGHT.paper,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: LIGHT.hairline,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: LIGHT.hairlineSoft,
  },
  eyebrow: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 10,
    letterSpacing: 0.6,
    color: LIGHT.goldDeep,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  title: {
    fontFamily: WEB_FONTS.heading,
    fontSize: 15,
    color: LIGHT.ink,
    letterSpacing: -0.1,
  },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7,
  },
  actionBtnHover: { backgroundColor: 'rgba(212,168,83,0.10)' },
  actionText: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 12,
    color: LIGHT.goldDeep,
    letterSpacing: 0.1,
  },

  body: { padding: 22 },
});
