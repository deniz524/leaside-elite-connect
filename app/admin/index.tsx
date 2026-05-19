import React, { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS } from '@/constants/theme';
import { useIsWebDesktop } from '@/hooks/useIsWebDesktop';
import { WebShell } from '@/components/web/WebShell';
import { WebAdmin } from '@/components/web/WebAdmin';

type Section = 'overview' | 'accounts' | 'events' | 'badges' | 'feed';

function StatWidget({ icon, label, value, color }: { icon: string; label: string; value: string | number; color: string }) {
  return (
    <View style={styles.widget}>
      <View style={[styles.widgetIcon, { backgroundColor: `${color}18`, borderColor: `${color}40` }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <Text style={styles.widgetValue}>{value}</Text>
      <Text style={styles.widgetLabel}>{label}</Text>
    </View>
  );
}

function SectionTab({ title, id, active, onPress }: { title: string; id: Section; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={[styles.tab, active && styles.tabActive]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{title}</Text>
    </TouchableOpacity>
  );
}

function NewAccountForm() {
  const [kidName, setKidName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');

  const generate = () => {
    if (!kidName || !parentEmail) {
      Alert.alert('Missing Info', 'Please enter the player name and parent email.');
      return;
    }
    const code = `EC-${kidName.replace(/\s/g,'').toUpperCase().slice(0,4)}-${Math.floor(1000 + Math.random() * 9000)}`;
    setGeneratedCode(code);
  };

  return (
    <View style={styles.formCard}>
      <Text style={styles.formTitle}>CREATE PARENT ACCOUNT</Text>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>PLAYER NAME</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Liam Chen"
          placeholderTextColor={COLORS.textDim}
          value={kidName}
          onChangeText={setKidName}
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>PARENT EMAIL</Text>
        <TextInput
          style={styles.input}
          placeholder="parent@email.com"
          placeholderTextColor={COLORS.textDim}
          value={parentEmail}
          onChangeText={setParentEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>TEAM</Text>
        <View style={[styles.input, styles.inputDisabled]}>
          <Text style={{ color: COLORS.gold, fontFamily: FONTS.bodyMedium }}>U10 Elite</Text>
        </View>
      </View>
      <TouchableOpacity style={styles.generateBtn} onPress={generate} activeOpacity={0.85}>
        <LinearGradient colors={[COLORS.goldLight, COLORS.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.generateBtnGrad}>
          <Text style={styles.generateBtnText}>GENERATE INVITE CODE</Text>
        </LinearGradient>
      </TouchableOpacity>
      {generatedCode ? (
        <View style={styles.codeResult}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
          <Text style={styles.codeResultText}>Invite Code: </Text>
          <Text style={styles.codeResultCode}>{generatedCode}</Text>
        </View>
      ) : null}
    </View>
  );
}

function QuickActions() {
  const actions = [
    { icon: 'calendar-outline', label: 'Add Event',      color: COLORS.practice },
    { icon: 'trophy-outline',   label: 'Award Badge',    color: COLORS.gold     },
    { icon: 'stats-chart',      label: 'Update Stats',   color: COLORS.success  },
    { icon: 'newspaper-outline',label: 'Post Article',   color: COLORS.textMuted },
    { icon: 'checkmark-circle-outline', label: 'Mark Attendance', color: COLORS.gold },
  ];

  return (
    <View style={styles.quickGrid}>
      {actions.map((a) => (
        <TouchableOpacity
          key={a.label}
          style={styles.quickAction}
          onPress={() => Alert.alert('Coming Soon', `${a.label} — full functionality coming in next update.`)}
          activeOpacity={0.8}
        >
          <View style={[styles.quickActionIcon, { borderColor: `${a.color}40`, backgroundColor: `${a.color}10` }]}>
            <Ionicons name={a.icon as any} size={22} color={a.color} />
          </View>
          <Text style={styles.quickActionLabel}>{a.label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function AdminScreen() {
  const { players, events, team } = useApp();
  const [activeSection, setActiveSection] = useState<Section>('overview');
  const isWebDesktop = useIsWebDesktop();

  if (isWebDesktop) {
    return (
      <WebShell>
        <WebAdmin />
      </WebShell>
    );
  }

  const goingCount = events.reduce((acc, e) => {
    return acc + Object.values(e.rsvps).filter(v => v === 'going').length;
  }, 0);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <LinearGradient colors={[COLORS.navyDeep, COLORS.navy]} style={styles.header}>
          <Text style={styles.headerLabel}>ADMIN</Text>
          <Text style={styles.headerTitle}>DASHBOARD</Text>
          <Text style={styles.headerSub}>{team.name} · Leaside Elite SC</Text>
        </LinearGradient>

        {/* Stats row */}
        <View style={styles.widgetRow}>
          <StatWidget icon="people"        label="PLAYERS"    value={players.length} color={COLORS.gold}     />
          <StatWidget icon="calendar"      label="EVENTS"     value={events.length}  color={COLORS.practice} />
          <StatWidget icon="checkmark"     label="RSVPs"      value={goingCount}     color={COLORS.success}  />
          <StatWidget icon="trophy"        label="BADGES"     value={players.reduce((a, p) => a + p.badges.length, 0)} color={COLORS.gold} />
        </View>

        {/* Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs}>
          {(['overview','accounts','events','badges','feed'] as Section[]).map((s) => (
            <SectionTab key={s} id={s} title={s.toUpperCase()} active={activeSection === s} onPress={() => setActiveSection(s)} />
          ))}
        </ScrollView>

        <View style={styles.content}>
          {activeSection === 'overview' && (
            <View>
              <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
              <QuickActions />
              <Text style={[styles.sectionTitle, { marginTop: 24 }]}>RECENT ACTIVITY</Text>
              <View style={styles.activityCard}>
                {[
                  { text: 'Liam Chen earned "Hat Trick Hero" badge',             time: '2 days ago',   icon: '🏆' },
                  { text: 'U10 Elite vs North Toronto FC added for Apr 26',       time: '3 days ago',   icon: '📅' },
                  { text: 'Emma Rodriguez reached Silver tier',                   time: '5 days ago',   icon: '🥈' },
                  { text: 'New article "Mental Prep Before Game Day" published',  time: '9 days ago',   icon: '📰' },
                ].map((item, i) => (
                  <View key={i} style={[styles.activityRow, i < 3 && { borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder }]}>
                    <Text style={styles.activityIcon}>{item.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.activityText}>{item.text}</Text>
                      <Text style={styles.activityTime}>{item.time}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {activeSection === 'accounts' && <NewAccountForm />}

          {activeSection === 'events' && (
            <View>
              <Text style={styles.sectionTitle}>UPCOMING EVENTS</Text>
              {events.map((e) => (
                <TouchableOpacity
                  key={e.id}
                  style={styles.listItem}
                  onPress={() => Alert.alert('Edit Event', 'Full event editor coming in next update.')}
                >
                  <View style={[styles.listDot, { backgroundColor: e.type === 'game' ? COLORS.gold : COLORS.practice }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.listItemTitle}>{e.type === 'game' ? `Game vs ${e.opponent}` : e.title}</Text>
                    <Text style={styles.listItemSub}>{e.date} · {e.time}</Text>
                  </View>
                  <Ionicons name="create-outline" size={16} color={COLORS.gold} />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {activeSection === 'badges' && (
            <View>
              <Text style={styles.sectionTitle}>BADGE MANAGEMENT</Text>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => Alert.alert('Award Badge', 'Select a player and badge to award. Full UI coming soon.')}
              >
                <LinearGradient colors={[COLORS.goldLight, COLORS.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addBtnGrad}>
                  <Ionicons name="trophy" size={18} color={COLORS.navy} />
                  <Text style={styles.addBtnText}>AWARD BADGE TO PLAYER</Text>
                </LinearGradient>
              </TouchableOpacity>
              <View style={styles.badgesOverview}>
                {players.map((p) => (
                  <View key={p.id} style={styles.listItem}>
                    <Text style={styles.listItemTitle}>{p.name}</Text>
                    <Text style={styles.listItemSub}>{p.badges.length} badges · {p.points} pts</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {activeSection === 'feed' && (
            <View>
              <Text style={styles.sectionTitle}>CONTENT FEED</Text>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => Alert.alert('New Article', 'Article editor coming in next update.')}
              >
                <LinearGradient colors={[COLORS.goldLight, COLORS.gold]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.addBtnGrad}>
                  <Ionicons name="add-circle" size={18} color={COLORS.navy} />
                  <Text style={styles.addBtnText}>POST NEW ARTICLE</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 },
  headerLabel: { fontFamily: FONTS.body, fontSize: 11, letterSpacing: 2, color: COLORS.gold },
  headerTitle: { fontFamily: FONTS.display, fontSize: 40, letterSpacing: 2, color: COLORS.white },
  headerSub: { fontFamily: FONTS.body, fontSize: 12, color: COLORS.textMuted, marginTop: 4 },

  widgetRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 10, marginTop: 4 },
  widget: {
    flex: 1, backgroundColor: COLORS.navyCard, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.cardBorder, padding: 12, alignItems: 'center', gap: 6,
  },
  widgetIcon: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  widgetValue: { fontFamily: FONTS.display, fontSize: 22, color: COLORS.white, lineHeight: 22 },
  widgetLabel: { fontFamily: FONTS.body, fontSize: 8, color: COLORS.textMuted, letterSpacing: 1, textAlign: 'center' },

  tabsScroll: { marginTop: 20 },
  tabs: { paddingHorizontal: 16, gap: 8 },
  tab: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1, borderColor: COLORS.cardBorder,
    backgroundColor: COLORS.navyCard,
  },
  tabActive: { borderColor: COLORS.gold, backgroundColor: 'rgba(212,168,83,0.12)' },
  tabText: { fontFamily: FONTS.bodyMedium, fontSize: 11, color: COLORS.textMuted, letterSpacing: 0.5 },
  tabTextActive: { color: COLORS.gold },

  content: { padding: 20 },
  sectionTitle: { fontFamily: FONTS.display, fontSize: 20, letterSpacing: 2, color: COLORS.white, marginBottom: 14 },

  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickAction: { width: '30%', alignItems: 'center', gap: 8, padding: 14, backgroundColor: COLORS.navyCard, borderRadius: 12, borderWidth: 1, borderColor: COLORS.cardBorder },
  quickActionIcon: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  quickActionLabel: { fontFamily: FONTS.bodyMedium, fontSize: 10, color: COLORS.textMuted, textAlign: 'center', lineHeight: 13 },

  activityCard: { backgroundColor: COLORS.navyCard, borderRadius: 14, borderWidth: 1, borderColor: COLORS.cardBorder, overflow: 'hidden' },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  activityIcon: { fontSize: 18 },
  activityText: { fontFamily: FONTS.bodyMedium, fontSize: 12, color: COLORS.white, lineHeight: 17 },
  activityTime: { fontFamily: FONTS.body, fontSize: 10, color: COLORS.textMuted, marginTop: 2 },

  formCard: { backgroundColor: COLORS.navyCard, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, padding: 20 },
  formTitle: { fontFamily: FONTS.display, fontSize: 22, letterSpacing: 1.5, color: COLORS.white, marginBottom: 20 },
  inputGroup: { marginBottom: 14 },
  inputLabel: { fontFamily: FONTS.bodyMedium, fontSize: 10, color: COLORS.gold, letterSpacing: 1, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.navy, borderRadius: 10, borderWidth: 1,
    borderColor: COLORS.cardBorder, padding: 13,
    fontFamily: FONTS.body, fontSize: 14, color: COLORS.white,
  },
  inputDisabled: { justifyContent: 'center' },
  generateBtn: { borderRadius: 10, overflow: 'hidden', marginTop: 6 },
  generateBtnGrad: { paddingVertical: 14, alignItems: 'center' },
  generateBtnText: { fontFamily: FONTS.display, fontSize: 16, letterSpacing: 2, color: COLORS.navy },
  codeResult: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14, justifyContent: 'center' },
  codeResultText: { fontFamily: FONTS.body, fontSize: 13, color: COLORS.textMuted },
  codeResultCode: { fontFamily: FONTS.bodyBold, fontSize: 14, color: COLORS.gold, letterSpacing: 1 },

  listItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, backgroundColor: COLORS.navyCard, borderRadius: 12, borderWidth: 1, borderColor: COLORS.cardBorder, marginBottom: 8 },
  listDot: { width: 8, height: 8, borderRadius: 4 },
  listItemTitle: { fontFamily: FONTS.bodyMedium, fontSize: 13, color: COLORS.white },
  listItemSub: { fontFamily: FONTS.body, fontSize: 11, color: COLORS.textMuted, marginTop: 2 },

  addBtn: { borderRadius: 10, overflow: 'hidden', marginBottom: 16 },
  addBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8 },
  addBtnText: { fontFamily: FONTS.display, fontSize: 16, letterSpacing: 2, color: COLORS.navy },

  badgesOverview: { gap: 8 },
});
