import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS } from '@/constants/theme';
import { Message } from '@/types';
import { PlayerAvatar } from '@/components/PlayerAvatar';
import { useIsWebDesktop } from '@/hooks/useIsWebDesktop';
import { WebShell } from '@/components/web/WebShell';
import { WebChat } from '@/components/web/WebChat';

function formatTime(iso: string) {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 || 12}:${m} ${ampm}`;
}

function MessageBubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
  const isStaff = message.senderRole === 'coach' || message.senderRole === 'head_coach' || message.senderRole === 'admin';

  if (isOwn) {
    return (
      <View style={styles.ownBubbleRow}>
        <View style={styles.ownBubble}>
          <Text style={styles.ownBubbleText}>{message.text}</Text>
          <Text style={styles.bubbleTime}>{formatTime(message.timestamp)}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.otherBubbleRow}>
      <PlayerAvatar size={32} isCoach={isStaff && message.senderRole !== 'admin'} isAdmin={message.senderRole === 'admin'} initials={message.senderName.split(' ').map(w => w[0]).join('').slice(0,2)} />
      <View style={styles.otherBubbleContent}>
        <View style={styles.bubbleSenderRow}>
          <Text style={styles.bubbleSender}>{message.senderName}</Text>
          {isStaff && (
            <View style={styles.staffBadge}>
              <Text style={styles.staffBadgeText}>
                {message.senderRole === 'admin' ? 'ADMIN' : 'COACH'}
              </Text>
            </View>
          )}
        </View>
        <View style={[styles.otherBubble, isStaff && styles.staffBubble]}>
          {isStaff && <View style={styles.staffAccentBar} />}
          <Text style={styles.otherBubbleText}>{message.text}</Text>
          <Text style={styles.bubbleTime}>{formatTime(message.timestamp)}</Text>
        </View>
      </View>
    </View>
  );
}

export default function ChatScreen() {
  const { messages, sendMessage, currentUser, team } = useApp();
  const [inputText, setInputText] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  const isWebDesktop = useIsWebDesktop();

  if (isWebDesktop) {
    return (
      <WebShell disableScroll>
        <WebChat />
      </WebShell>
    );
  }

  const teamMessages = messages; // already scoped to current team by AppContext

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
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerLabel}>TEAM CHAT</Text>
          <Text style={styles.headerTeam}>{team.name}</Text>
        </View>
        <View style={styles.onlineIndicator}>
          <View style={styles.onlineDot} />
          <Text style={styles.onlineText}>12 members</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.messageList}
          contentContainerStyle={styles.messageContent}
          showsVerticalScrollIndicator={false}
        >
          {teamMessages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentUser?.id}
            />
          ))}
        </ScrollView>

        <View style={styles.inputBar}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Message the team..."
              placeholderTextColor={COLORS.textDim}
              multiline
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={Platform.OS !== 'web' ? handleSend : undefined}
            />
          </View>
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!inputText.trim()}
            activeOpacity={0.85}
          >
            <Ionicons name="send" size={18} color={inputText.trim() ? COLORS.navy : COLORS.textDim} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20,
    borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  headerLabel: { fontFamily: FONTS.body, fontSize: 11, letterSpacing: 2, color: COLORS.gold },
  headerTeam: { fontFamily: FONTS.display, fontSize: 28, letterSpacing: 1.5, color: COLORS.white },
  onlineIndicator: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  onlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#4CAF50' },
  onlineText: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted },

  messageList: { flex: 1 },
  messageContent: { padding: 16, gap: 14, paddingBottom: 8 },

  ownBubbleRow: { alignItems: 'flex-end' },
  ownBubble: {
    backgroundColor: COLORS.gold, borderRadius: 16, borderBottomRightRadius: 4,
    paddingHorizontal: 14, paddingVertical: 10, maxWidth: '78%',
  },
  ownBubbleText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.navy, lineHeight: 20 },

  otherBubbleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  bubbleAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: COLORS.cardBorder },
  otherBubbleContent: { flex: 1, maxWidth: '78%' },
  bubbleSenderRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4, paddingLeft: 2 },
  bubbleSender: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.white },
  staffBadge: {
    backgroundColor: 'rgba(212,168,83,0.2)', borderRadius: 4,
    paddingHorizontal: 5, paddingVertical: 1, borderWidth: 1, borderColor: COLORS.border,
  },
  staffBadgeText: { fontFamily: FONTS.bodyBold, fontSize: 8, color: COLORS.gold, letterSpacing: 0.8 },

  otherBubble: {
    backgroundColor: COLORS.navyCard, borderRadius: 16, borderBottomLeftRadius: 4,
    paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: COLORS.cardBorder, overflow: 'hidden',
  },
  staffBubble: { borderColor: COLORS.border },
  staffAccentBar: {
    position: 'absolute', left: 0, top: 0, bottom: 0,
    width: 3, backgroundColor: COLORS.gold,
  },
  otherBubbleText: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.white, lineHeight: 20, paddingLeft: 4 },
  bubbleTime: { fontFamily: FONTS.body, fontSize: 10, color: 'rgba(0,0,0,0.35)', marginTop: 4, textAlign: 'right' },

  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    paddingHorizontal: 16, paddingVertical: 12,
    borderTopWidth: 1, borderTopColor: COLORS.cardBorder,
    backgroundColor: COLORS.navyCard,
  },
  inputWrapper: {
    flex: 1, backgroundColor: COLORS.navy,
    borderRadius: 22, borderWidth: 1, borderColor: COLORS.cardBorder,
    paddingHorizontal: 16, paddingVertical: 10, minHeight: 44,
    justifyContent: 'center',
  },
  input: { fontFamily: FONTS.body, fontSize: 14, color: COLORS.white, maxHeight: 100 },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.gold, alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: COLORS.navyCard, borderWidth: 1, borderColor: COLORS.cardBorder },
});
