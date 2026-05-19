import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, Pressable, TextInput, ScrollView, Platform, Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { WEB_FONTS, LIGHT } from '@/constants/theme';
import { PageHeader } from './PageHeader';
import { Pill } from './Pill';
import { Message, Team } from '@/types';
import {
  loadAllTeams, loadMessages, sendMessage as sendMessageQuery,
  loadReactionsForTeam, toggleReaction, ReactionRow,
} from '@/lib/queries';
import { supabase } from '@/lib/supabase';

const QUICK_EMOJIS = ['👍', '❤️', '🎉', '😂', '🔥', '⚽', '💯', '👏'];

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

function ReactionBar({
  reactions, currentUserId, onToggle, align,
}: {
  reactions: ReactionRow[];
  currentUserId: string | null;
  onToggle: (emoji: string) => void;
  align: 'left' | 'right';
}) {
  const [pickerOpen, setPickerOpen] = useState(false);

  // Group reactions by emoji
  const groups = new Map<string, { count: number; mine: boolean }>();
  reactions.forEach(r => {
    const g = groups.get(r.emoji) ?? { count: 0, mine: false };
    g.count += 1;
    if (r.user_id === currentUserId) g.mine = true;
    groups.set(r.emoji, g);
  });
  const entries = Array.from(groups.entries());

  return (
    <View style={[
      reactionStyles.bar,
      align === 'right' && { justifyContent: 'flex-end' },
    ]}>
      {entries.map(([emoji, { count, mine }]) => (
        <Pressable
          key={emoji}
          onPress={() => onToggle(emoji)}
          style={({ hovered }: any) => [
            reactionStyles.chip,
            mine && reactionStyles.chipActive,
            hovered && !mine && reactionStyles.chipHover,
          ]}
        >
          <Text style={reactionStyles.chipEmoji}>{emoji}</Text>
          <Text style={[reactionStyles.chipCount, mine && reactionStyles.chipCountActive]}>
            {count}
          </Text>
        </Pressable>
      ))}

      <View style={{ position: 'relative' }}>
        <Pressable
          onPress={() => setPickerOpen(o => !o)}
          style={({ hovered }: any) => [
            reactionStyles.addBtn,
            hovered && reactionStyles.addBtnHover,
            pickerOpen && reactionStyles.addBtnHover,
          ]}
        >
          <Ionicons name="happy-outline" size={14} color={LIGHT.inkMuted} />
        </Pressable>

        {pickerOpen ? (
          <>
            <Pressable
              onPress={() => setPickerOpen(false)}
              style={reactionStyles.pickerScrim as any}
            />
            <View style={[
              reactionStyles.picker,
              align === 'right' ? { right: 0 } : { left: 0 },
            ]}>
              {QUICK_EMOJIS.map(e => (
                <Pressable
                  key={e}
                  onPress={() => { onToggle(e); setPickerOpen(false); }}
                  style={({ hovered }: any) => [
                    reactionStyles.pickerBtn,
                    hovered && reactionStyles.pickerBtnHover,
                  ]}
                >
                  <Text style={reactionStyles.pickerEmoji}>{e}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

function MessageBubble({
  message, isOwn, reactions, currentUserId, onToggleReaction,
}: {
  message: Message; isOwn: boolean;
  reactions: ReactionRow[];
  currentUserId: string | null;
  onToggleReaction: (emoji: string) => void;
}) {
  const isStaff = message.senderRole === 'coach' || message.senderRole === 'head_coach' || message.senderRole === 'admin';

  // Mount animation: fade in + slight slide up.
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, friction: 8, tension: 60 }),
    ]).start();
  }, []);

  const animStyle = { opacity, transform: [{ translateY }] };

  if (isOwn) {
    return (
      <Animated.View style={[bubbleStyles.ownRow, animStyle]}>
        <View style={{ alignItems: 'flex-end' }}>
          <View style={bubbleStyles.ownBubble}>
            <Text style={bubbleStyles.ownText}>{message.text}</Text>
            <Text style={bubbleStyles.ownTime}>{formatTime(message.timestamp)}</Text>
          </View>
          <ReactionBar
            reactions={reactions}
            currentUserId={currentUserId}
            onToggle={onToggleReaction}
            align="right"
          />
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[bubbleStyles.otherRow, animStyle]}>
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
        <ReactionBar
          reactions={reactions}
          currentUserId={currentUserId}
          onToggle={onToggleReaction}
          align="left"
        />
      </View>
    </Animated.View>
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
  const { currentUser, team } = useApp();
  const [inputText, setInputText] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  const currentUserId = currentUser?.id ?? null;

  // Reactions for the currently-selected team
  const [reactions, setReactions] = useState<ReactionRow[]>([]);

  async function handleToggleReaction(messageId: string, emoji: string) {
    // optimistic update
    setReactions(prev => {
      const exists = prev.some(r =>
        r.message_id === messageId && r.user_id === currentUserId && r.emoji === emoji
      );
      if (exists) {
        return prev.filter(r =>
          !(r.message_id === messageId && r.user_id === currentUserId && r.emoji === emoji)
        );
      }
      if (!currentUserId) return prev;
      return [...prev, { message_id: messageId, user_id: currentUserId, emoji }];
    });
    await toggleReaction(messageId, emoji);
  }

  // Admin sees a list of every team they can switch between.
  // Parents/coaches stay locked to their own team.
  const isAdmin = currentUser?.role === 'admin';

  const [allTeams, setAllTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(
    team.id || null,
  );
  const [teamMessages, setTeamMessages] = useState<Message[]>([]);

  const selectedTeam: Team | null =
    allTeams.find(t => t.id === selectedTeamId)
    ?? (team.id ? team : null);

  // Load available teams once we know the user's role
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (isAdmin) {
        const ts = await loadAllTeams();
        if (cancelled) return;
        setAllTeams(ts);
        // Stay on the current selection if it still exists; otherwise pick first.
        if (!ts.find(t => t.id === selectedTeamId) && ts.length > 0) {
          setSelectedTeamId(ts[0].id);
        }
      } else {
        setAllTeams(team.id ? [team] : []);
        if (team.id) setSelectedTeamId(team.id);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, team.id]);

  // Load messages + reactions whenever the selected team changes
  useEffect(() => {
    if (!selectedTeamId) { setTeamMessages([]); setReactions([]); return; }
    let cancelled = false;
    (async () => {
      const [ms, rs] = await Promise.all([
        loadMessages(selectedTeamId),
        loadReactionsForTeam(selectedTeamId),
      ]);
      if (cancelled) return;
      setTeamMessages(ms);
      setReactions(rs);
    })();
    return () => { cancelled = true; };
  }, [selectedTeamId]);

  // Realtime: subscribe to message + reaction changes on the selected team.
  // We append directly from the payload instead of refetching, so new bubbles
  // appear immediately without a round-trip to /messages.
  useEffect(() => {
    if (!selectedTeamId) return;
    let cancelled = false;
    let activeChannel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      // Make sure the realtime websocket carries the user's JWT — otherwise
      // RLS silently drops postgres_changes events for this client.
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        supabase.realtime.setAuth(session.access_token);
      }
      if (cancelled) return;

      activeChannel = supabase
        .channel(`chat:team:${selectedTeamId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `team_id=eq.${selectedTeamId}` },
          async (payload: any) => {
            const row = payload.new;
            if (!row) return;
            // Look up sender profile for the name/role chip.
            const { data: prof } = await supabase
              .from('profiles')
              .select('full_name, role')
              .eq('id', row.sender_id)
              .maybeSingle();
            const incoming: Message = {
              id: row.id,
              teamId: row.team_id,
              senderId: row.sender_id,
              senderName: prof?.full_name ?? 'Member',
              senderRole: (prof?.role ?? 'parent') as any,
              text: row.body,
              timestamp: row.created_at,
            };
            setTeamMessages(prev => {
              if (prev.some(m => m.id === incoming.id)) return prev;
              // Replace a matching optimistic temp row from the same sender.
              const withoutTemp = prev.filter(m =>
                !(m.id.startsWith('temp-')
                  && m.senderId === incoming.senderId
                  && m.text === incoming.text)
              );
              return [...withoutTemp, incoming];
            });
          },
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'message_reactions' },
          async () => {
            // Reactions table has no team_id column; just refetch all for this team.
            const fresh = await loadReactionsForTeam(selectedTeamId);
            setReactions(fresh);
          },
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (activeChannel) supabase.removeChannel(activeChannel);
    };
  }, [selectedTeamId]);

  async function sendMessage(text: string) {
    if (!selectedTeamId || !currentUser) return;
    // Optimistic append so the bubble shows instantly. The realtime INSERT
    // handler will refetch and replace this temp row with the server row.
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimistic: Message = {
      id: tempId,
      teamId: selectedTeamId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderRole: currentUser.role,
      text,
      timestamp: new Date().toISOString(),
    };
    setTeamMessages(prev => [...prev, optimistic]);
    try {
      await sendMessageQuery(selectedTeamId, text);
    } catch {
      setTeamMessages(prev => prev.filter(m => m.id !== tempId));
    }
  }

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

  // Initial scroll-to-bottom when the chat first mounts.
  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 200);
  }, []);

  // Whenever a new message arrives (sent by us OR pushed via realtime),
  // smoothly scroll to bottom so the new bubble is visible.
  useEffect(() => {
    if (teamMessages.length === 0) return;
    const t = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(t);
  }, [teamMessages.length]);

  return (
    <View style={{ flex: 1, minHeight: 0 as any }}>
      <PageHeader
        eyebrow="Communications"
        title="Team Chat"
        subtitle={
          isAdmin
            ? 'Every team in the club. Pick a channel on the left.'
            : `Connect with coaches and families on the ${team.name} squad.`
        }
      />

      <View style={styles.layout}>
        {/* Channel list */}
        <View style={styles.sidebar}>
          <Text style={styles.sidebarLabel}>
            {isAdmin ? `TEAMS · ${allTeams.length}` : 'CHANNEL'}
          </Text>
          {allTeams.length === 0 ? (
            <Text style={styles.sidebarEmpty}>No team yet</Text>
          ) : (
            allTeams.map(t => (
              <ChannelRow
                key={t.id}
                name={t.name}
                last={
                  t.id === selectedTeamId
                    ? (teamMessages.length === 0
                        ? 'No messages yet'
                        : teamMessages[teamMessages.length - 1].text.slice(0, 60))
                    : t.ageGroup
                }
                active={t.id === selectedTeamId}
                onPress={isAdmin ? () => setSelectedTeamId(t.id) : undefined}
              />
            ))
          )}

          {!isAdmin ? (
            <>
              <Text style={[styles.sidebarLabel, { marginTop: 22 }]}>COMING SOON</Text>
              <Text style={styles.sidebarHint}>
                Coaches-only channels, private parent threads, and direct messages will land in a future update.
              </Text>
            </>
          ) : null}
        </View>

        {/* Conversation pane */}
        <View style={styles.thread}>
          <View style={styles.threadHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.threadTitle}>
                # {selectedTeam?.name ?? 'No channel selected'}
              </Text>
              <Text style={styles.threadSub}>
                {selectedTeam
                  ? `Active channel · everyone on ${selectedTeam.name}`
                  : 'Select a team on the left'}
              </Text>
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
            {grouped.length === 0 ? (
              <View style={styles.emptyWrap}>
                <Ionicons name="chatbubbles-outline" size={26} color={LIGHT.inkDim} />
                <Text style={styles.emptyTitle}>No messages yet</Text>
                <Text style={styles.emptyBody}>
                  {team.id
                    ? 'Say hi to the team — your message will be the first one in this channel.'
                    : 'You need to be on a team before chat goes live.'}
                </Text>
              </View>
            ) : (
              grouped.map(g => (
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
                      reactions={reactions.filter(r => r.message_id === m.id)}
                      currentUserId={currentUserId}
                      onToggleReaction={(emoji) => handleToggleReaction(m.id, emoji)}
                    />
                  ))}
                </View>
              ))
            )}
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

const styles = StyleSheet.create({
  layout: {
    flex: 1,
    minHeight: 0 as any,
    flexDirection: 'row',
    gap: 20,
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
  sidebarEmpty: {
    fontFamily: WEB_FONTS.body, fontSize: 12, color: LIGHT.inkMuted,
    paddingHorizontal: 8, paddingVertical: 6,
  },
  sidebarHint: {
    fontFamily: WEB_FONTS.body, fontSize: 11, color: LIGHT.inkMuted,
    paddingHorizontal: 8, lineHeight: 16,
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

  emptyWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 6,
  },
  emptyTitle: {
    fontFamily: WEB_FONTS.heading, fontSize: 16, color: LIGHT.ink, marginTop: 6,
  },
  emptyBody: {
    fontFamily: WEB_FONTS.body, fontSize: 13, color: LIGHT.inkMuted,
    textAlign: 'center', maxWidth: 360, lineHeight: 19,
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

const reactionStyles = StyleSheet.create({
  bar: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    flexWrap: 'wrap', marginTop: 6,
  },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: LIGHT.paper,
    borderWidth: 1, borderColor: LIGHT.hairline,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '120ms' } as any) : null),
  },
  chipHover: { borderColor: LIGHT.goldDeep, backgroundColor: LIGHT.creamSoft },
  chipActive: { backgroundColor: 'rgba(212,168,83,0.18)', borderColor: LIGHT.goldDeep },
  chipEmoji: { fontSize: 13 },
  chipCount: { fontFamily: WEB_FONTS.bold, fontSize: 11, color: LIGHT.inkSoft },
  chipCountActive: { color: LIGHT.goldDeep },

  addBtn: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: LIGHT.paper,
    borderWidth: 1, borderColor: LIGHT.hairlineSoft,
    ...(Platform.OS === 'web' ? ({ transitionDuration: '120ms' } as any) : null),
  },
  addBtnHover: { borderColor: LIGHT.goldDeep, backgroundColor: LIGHT.creamSoft },

  pickerScrim: {
    position: 'fixed' as any, top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 99,
  },
  picker: {
    position: 'absolute',
    top: 32,
    flexDirection: 'row', gap: 2,
    padding: 6,
    backgroundColor: LIGHT.paper,
    borderRadius: 12,
    borderWidth: 1, borderColor: LIGHT.hairline,
    zIndex: 100,
    ...(Platform.OS === 'web'
      ? ({ boxShadow: '0 10px 24px -12px rgba(13,27,46,0.20)' } as any)
      : null),
  },
  pickerBtn: {
    width: 32, height: 32, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
    ...(Platform.OS === 'web' ? ({ transitionDuration: '100ms' } as any) : null),
  },
  pickerBtnHover: { backgroundColor: LIGHT.creamSoft },
  pickerEmoji: { fontSize: 18 },
});
