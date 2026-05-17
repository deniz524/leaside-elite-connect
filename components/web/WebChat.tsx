import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, TextInput, ScrollView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';
import { PageHeader } from './PageHeader';
import { Pill } from './Pill';
import { Message } from '@/types';

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${m} ${ampm}`;
}

function formatDayHeader(iso: string) {
  const d = new Date(iso);
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
}

function MessageBubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
  const isStaff = message.senderRole === 'coach' || message.senderRole === 'head_coach' || message.senderRole === 'admin';

  if (isOwn) {
    return (
      <View style={bubbleStyles.ownRow}>
        <View style={bubbleStyles.ownBubble}>
          <Text style={bubbleStyles.ownText}>{message.text}</Text>
          <Text style={bubbleStyles.ownTime}>{formatTime(message.timestamp)}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={bubbleStyles.otherRow}>
      <View style={bubbleStyles.avatar}>
        <Text style={bubbleStyles.avatarInitials}>{getInitials(message.senderName)}</Text>
      </View>
      <View style={{ flex: 1, minWidth: 0, maxWidth: 640 }}>
        <View style={bubbleStyles.senderRow}>
          <Text style={bubbleStyles.sender}>{message.senderName}</Text>
          {isStaff ? (
            <Pill
              label={message.senderRole === 'admin' ? 'ADMIN'
                : message.senderRole === 'head_coach' ? 'HEAD COACH' : 'COACH'}
              tone={message.senderRole === 'admin' ? 'warn' : 'info'}
            />
          ) : null}
          <Text style={bubbleStyles.time}>{formatTime(message.timestamp)}</Text>
        </View>
        <View style={[bubbleStyles.otherBubble, isStaff && bubbleStyles.staffBubble]}>
          {isStaff ? <View style={bubbleStyles.staffStripe} /> : null}
          <Text style={bubbleStyles.otherText}>{message.text}</Text>
        </View>
      </View>
    </View>
  );
}

function ChannelRow({ name, last, active, onPress, unread }: {
  name: string; last: string; active?: boolean; onPress?: () => void; unread?: number;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered }: any) => [
        channelStyles.row,
        hovered && !active && channelStyles.rowHover,
        active && channelStyles.rowActive,
      ]}
    >
      <View style={[channelStyles.iconWell, active && channelStyles.iconWellActive]}>
        <Ionicons name="people" size={14} color={active ? LIGHT.gold : LIGHT.inkMuted} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={[channelStyles.name, active && channelStyles.nameActive]} numberOfLines={1}>{name}</Text>
        <Text style={channelStyles.last} numberOfLines={1}>{last}</Text>
      </View>
      {unread ? (
        <View style={channelStyles.unread}><Text style={channelStyles.unreadText}>{unread}</Text></View>
      ) : null}
    </Pressable>
  );
}

export function WebChat() {
  const { messages, sendMessage, currentUser, team } = useApp();
  const [inputText, setInputText] = useState('');
  const scrollRef = useRef<ScrollView>(null);

  const teamMessages = messages.filter(m => m.teamId === 'team-u10-elite');

  // Group by day
  const grouped = teamMessages.reduce((acc: { day: string; items: Message[] }[], m) => {
    const day = formatDayHeader(m.timestamp);
    const last = acc[acc.length - 1];
    if (last && last.day === day) last.items.push(m);
    else acc.push({ day, items: [m] });
    return acc;
  }, []);

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    sendMessage(trimmed);
    setInputText('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  };

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 200);
  }, []);

  return (
    <View>
      <PageHeader
        eyebrow="Communications"
        title="Team Chat"
        subtitle={`Connect with coaches and families on the ${team.name} squad.`}
        right={
          <View style={headerStyles.statusRow}>
            <View style={headerStyles.onlineDot} />
            <Text style={headerStyles.statusText}>12 members · 3 online</Text>
          </View>
        }
      />

      <View style={styles.layout}>
        {/* Channel list */}
        <View style={styles.sidebar}>
          <Text style={styles.sidebarLabel}>CHANNELS</Text>
          <ChannelRow
            name={team.name}
            last="Coach Marcus · GAME DAY REMINDER..."
            active
          />
          <ChannelRow
            name="Coaches Only"
            last="Substitution rotations for Sat..."
            unread={2}
          />
          <ChannelRow
            name="Parents"
            last="Carpool coordination for game..."
          />

          <Text style={[styles.sidebarLabel, { marginTop: 22 }]}>DIRECT MESSAGES</Text>
          <ChannelRow name="Coach Marcus"     last="Sure — see you Tuesday at 4." />
          <ChannelRow name="Sarah Williams"   last="Thanks for the update!" />
        </View>

        {/* Conversation pane */}
        <View style={styles.thread}>
          <View style={styles.threadHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.threadTitle}># {team.name}</Text>
              <Text style={styles.threadSub}>Active channel · everyone on the squad</Text>
            </View>
            <Pressable style={({ hovered }: any) => [styles.iconBtn, hovered && styles.iconBtnHover]}>
              <Ionicons name="search" size={16} color={LIGHT.inkMuted} />
            </Pressable>
            <Pressable style={({ hovered }: any) => [styles.iconBtn, hovered && styles.iconBtnHover]}>
              <Ionicons name="ellipsis-horizontal" size={16} color={LIGHT.inkMuted} />
            </Pressable>
          </View>

          <ScrollView
            ref={scrollRef}
            style={styles.messageList}
            contentContainerStyle={styles.messageContent}
            showsVerticalScrollIndicator={false}
          >
            {grouped.map(g => (
              <View key={g.day} style={styles.dayGroup}>
                <View style={styles.dayHeader}>
                  <View style={styles.dayLine} />
                  <Text style={styles.dayText}>{g.day}</Text>
                  <View style={styles.dayLine} />
                </View>
                {g.items.map(m => (
                  <MessageBubble
                    key={m.id}
                    message={m}
                    isOwn={m.senderId === currentUser?.id}
                  />
                ))}
              </View>
            ))}
          </ScrollView>

          <View style={styles.inputBar}>
            <View style={styles.inputWrap}>
              <TextInput
                value={inputText}
                onChangeText={setInputText}
                placeholder={`Message ${team.name}…  (Shift+Enter for new line)`}
                placeholderTextColor={LIGHT.inkDim}
                multiline
                style={styles.input}
                onKeyPress={(e: any) => {
                  const key = e.nativeEvent?.key ?? e.key;
                  const shift = e.shiftKey ?? e.nativeEvent?.shiftKey;
                  if (key === 'Enter' && !shift) {
                    e.preventDefault?.();
                    handleSend();
                  }
                }}
              />
            </View>
            <Pressable
              onPress={handleSend}
              disabled={!inputText.trim()}
              style={({ hovered }: any) => [
                styles.sendBtn,
                !inputText.trim() && styles.sendBtnDisabled,
                inputText.trim() && hovered && styles.sendBtnHover,
              ]}
            >
              <Ionicons
                name="arrow-up"
                size={16}
                color={inputText.trim() ? '#fff' : LIGHT.inkDim}
              />
              <Text style={[
                styles.sendBtnText,
                !inputText.trim() && styles.sendBtnTextDisabled,
              ]}>Send</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const headerStyles = StyleSheet.create({
  statusRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: LIGHT.paper,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 999,
  },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: LIGHT.emeraldFg },
  statusText: { fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkSoft },
});

const styles = StyleSheet.create({
  layout: {
    flexDirection: 'row',
    gap: 20,
    // Web flexbox: fill viewport minus header/padding; keep a sane floor.
    ...(Platform.OS === 'web'
      ? ({ height: 'calc(100vh - 260px)' as any, minHeight: 560 } as any)
      : { height: 720 }),
  },
  sidebar: {
    width: 260,
    backgroundColor: LIGHT.paper,
    borderRadius: 18,
    borderWidth: 1, borderColor: LIGHT.hairline,
    padding: 16,
  },
  sidebarLabel: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.8,
    color: LIGHT.inkMuted, marginBottom: 6, paddingHorizontal: 8, textTransform: 'uppercase',
  },

  thread: {
    flex: 1,
    backgroundColor: LIGHT.paper,
    borderRadius: 18,
    borderWidth: 1, borderColor: LIGHT.hairline,
    overflow: 'hidden',
    // Required for the inner ScrollView to scroll instead of stretching
    // the column and pushing the input bar out of view (web flexbox quirk).
    minHeight: 0 as any,
  },
  threadHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 22, paddingVertical: 18,
    borderBottomWidth: 1, borderBottomColor: LIGHT.hairlineSoft,
    flexShrink: 0,
  },
  threadTitle: {
    fontFamily: WEB_FONTS.heading, fontSize: 15, color: LIGHT.ink, letterSpacing: -0.2,
  },
  threadSub: {
    fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted, marginTop: 2,
  },
  iconBtn: {
    width: 34, height: 34, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  iconBtnHover: { backgroundColor: LIGHT.creamSoft },

  messageList: {
    flex: 1,
    // Same flexbox quirk: the ScrollView itself must be allowed to shrink
    // below its content size so it scrolls instead of forcing layout overflow.
    minHeight: 0 as any,
  },
  messageContent: { padding: 24, gap: 28 },

  dayGroup: { gap: 22 },
  dayHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  dayLine: { flex: 1, height: 1, backgroundColor: LIGHT.hairlineSoft },
  dayText: {
    fontFamily: WEB_FONTS.subheading, fontSize: 10, letterSpacing: 0.8, color: LIGHT.inkMuted, textTransform: 'uppercase',
  },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 22, paddingVertical: 18,
    borderTopWidth: 1, borderTopColor: LIGHT.hairlineSoft,
    backgroundColor: LIGHT.creamSoft,
    flexShrink: 0,
  },
  inputWrap: {
    flex: 1,
    backgroundColor: LIGHT.paper,
    borderRadius: 14,
    borderWidth: 1, borderColor: LIGHT.hairline,
    paddingHorizontal: 16, paddingVertical: 12,
    minHeight: 48,
  },
  input: {
    fontFamily: WEB_FONTS.body, fontSize: 14, color: LIGHT.ink,
    minHeight: 24, maxHeight: 100,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  sendBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: LIGHT.ink,
    paddingHorizontal: 18, height: 48,
    borderRadius: 14,
  },
  sendBtnHover: { backgroundColor: '#1a2d48' },
  sendBtnDisabled: {
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
  },
  sendBtnText: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: '#fff' },
  sendBtnTextDisabled: { color: LIGHT.inkDim },
});

const channelStyles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 10, paddingVertical: 9,
    borderRadius: 10, marginBottom: 2,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '140ms' } as any) : null),
  },
  rowHover: { backgroundColor: LIGHT.creamSoft },
  rowActive: { backgroundColor: LIGHT.cream },
  iconWell: {
    width: 30, height: 30, borderRadius: 9,
    backgroundColor: LIGHT.creamSoft,
    alignItems: 'center', justifyContent: 'center',
  },
  iconWellActive: { backgroundColor: 'rgba(212,168,83,0.16)' },
  name: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },
  nameActive: { color: LIGHT.ink },
  last: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 1 },
  unread: {
    minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: LIGHT.goldDeep,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 5,
  },
  unreadText: { fontFamily: WEB_FONTS.bold, fontSize: 10, color: '#fff' },
});

const bubbleStyles = StyleSheet.create({
  ownRow: { alignItems: 'flex-end' },
  ownBubble: {
    backgroundColor: LIGHT.ink,
    borderRadius: 16,
    borderTopRightRadius: 4,
    paddingHorizontal: 14, paddingVertical: 10,
    maxWidth: 600,
  },
  ownText: { fontFamily: WEB_FONTS.body, fontSize: 14, color: '#fff', lineHeight: 20 },
  ownTime: { fontFamily: WEB_FONTS.body, fontSize: 10, color: 'rgba(255,255,255,0.5)', marginTop: 4, textAlign: 'right' },

  otherRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  avatar: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: LIGHT.creamSoft,
    borderWidth: 1, borderColor: LIGHT.hairline,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInitials: {
    fontFamily: WEB_FONTS.heading, fontSize: 12,
    color: LIGHT.goldDeep, letterSpacing: -0.2,
  },
  senderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 5 },
  sender: { fontFamily: WEB_FONTS.subheading, fontSize: 13, color: LIGHT.ink },
  time: { fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted },

  otherBubble: {
    backgroundColor: LIGHT.creamSoft,
    borderRadius: 16, borderTopLeftRadius: 4,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: LIGHT.hairlineSoft,
    overflow: 'hidden',
    position: 'relative',
  },
  staffBubble: { borderColor: 'rgba(212,168,83,0.30)' },
  staffStripe: {
    position: 'absolute', left: 0, top: 0, bottom: 0,
    width: 3, backgroundColor: LIGHT.gold,
  },
  otherText: { fontFamily: WEB_FONTS.body, fontSize: 14, color: LIGHT.ink, lineHeight: 20, paddingLeft: 6 },
});
