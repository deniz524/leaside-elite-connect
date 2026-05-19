import React from 'react';
import {
  View, Text, StyleSheet, Pressable, ScrollView, Image, Platform,
} from 'react-native';
import { useRouter, usePathname } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, WEB_FONTS, LIGHT } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

type IoniconsName = React.ComponentProps<typeof Ionicons>['name'];

interface NavItem {
  key: string;
  label: string;
  icon: IoniconsName;
  route: string;
  role?: 'admin' | 'coach';
}

const NAV_ITEMS: NavItem[] = [
  { key: 'home',     label: 'Dashboard', icon: 'grid-outline',        route: '/(tabs)' },
  { key: 'schedule', label: 'Schedule',  icon: 'calendar-outline',    route: '/(tabs)/schedule' },
  { key: 'chat',     label: 'Team Chat', icon: 'chatbubbles-outline', route: '/(tabs)/chat' },
  { key: 'roster',   label: 'Roster',    icon: 'people-outline',      route: '/(tabs)/roster' },
  { key: 'profile',  label: 'Profile',   icon: 'person-outline',      route: '/(tabs)/profile' },
];

const ADMIN_ITEM: NavItem = {
  key: 'admin', label: 'Admin Tools', icon: 'shield-checkmark-outline', route: '/admin',
};

function activeKeyFromPath(pathname: string): string {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.includes('/schedule')) return 'schedule';
  if (pathname.includes('/chat'))     return 'chat';
  if (pathname.includes('/roster'))   return 'roster';
  if (pathname.includes('/profile'))  return 'profile';
  if (pathname.includes('/player'))   return 'roster';
  if (pathname.includes('/event'))    return 'schedule';
  return 'home';
}

function NavRow({ item, active, onPress }: { item: NavItem; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ hovered, pressed }: any) => [
        styles.navItem,
        hovered && !active && styles.navItemHover,
        pressed && styles.navItemPressed,
        active && styles.navItemActive,
      ]}
    >
      {active && <View style={styles.navStripe} />}
      <Ionicons
        name={item.icon}
        size={17}
        color={active ? LIGHT.gold : 'rgba(255,255,255,0.55)'}
      />
      <Text style={[styles.navLabel, active && styles.navLabelActive]}>
        {item.label}
      </Text>
    </Pressable>
  );
}

export function WebShell({
  children,
  disableScroll,
}: { children: React.ReactNode; disableScroll?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentUser, logout } = useApp();
  const active = activeKeyFromPath(pathname);

  const showAdmin = currentUser?.role === 'admin';
  const initials = (currentUser?.name ?? '')
    .split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const roleLabel = currentUser?.role === 'head_coach' ? 'HEAD COACH'
    : (currentUser?.role ?? '').toUpperCase();

  return (
    <View style={styles.shell}>
      {/* SIDEBAR */}
      <View style={styles.sidebar}>
        <View>
          <View style={styles.sidebarBrand}>
            <View style={styles.logoMark}>
              <Text style={styles.logoMarkLetter}>L</Text>
              <View style={styles.logoMarkDot} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.brandTitle}>LEASIDE ELITE</Text>
              <Text style={styles.brandSub}>Member Portal</Text>
            </View>
          </View>

          <View style={styles.sidebarSection}>
            <Text style={styles.sidebarSectionLabel}>MAIN</Text>
            <View style={styles.navGroup}>
              {NAV_ITEMS.map(item => (
                <NavRow
                  key={item.key}
                  item={item}
                  active={active === item.key}
                  onPress={() => router.push(item.route as any)}
                />
              ))}
            </View>
          </View>

          {showAdmin && (
            <View style={styles.sidebarSection}>
              <Text style={styles.sidebarSectionLabel}>STAFF</Text>
              <View style={styles.navGroup}>
                <NavRow
                  item={ADMIN_ITEM}
                  active={active === 'admin'}
                  onPress={() => router.push(ADMIN_ITEM.route as any)}
                />
              </View>
            </View>
          )}
        </View>

        {/* USER FOOTER */}
        <View style={styles.sidebarFooter}>
          <View style={styles.userCard}>
            <View style={styles.userAvatar}>
              <Text style={styles.userInitials}>{initials}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.userName} numberOfLines={1}>{currentUser?.name}</Text>
              <Text style={styles.userRole}>{roleLabel}</Text>
            </View>
            <Pressable
              onPress={logout}
              style={({ hovered }: any) => [styles.signOut, hovered && styles.signOutHover]}
            >
              <Ionicons name="log-out-outline" size={15} color="rgba(255,255,255,0.55)" />
            </Pressable>
          </View>
        </View>
      </View>

      {/* MAIN CONTENT */}
      {disableScroll ? (
        <View style={[styles.main, { overflow: 'hidden' as any }]}>
          <View style={[styles.mainContent, { flex: 1, paddingBottom: 24 }]}>
            {children}
          </View>
        </View>
      ) : (
        <ScrollView
          style={styles.main}
          contentContainerStyle={styles.mainContent}
          showsVerticalScrollIndicator={false}
        >
          {children}
          <View style={{ height: 64 }} />
        </ScrollView>
      )}
    </View>
  );
}

const SIDEBAR_WIDTH = 256;

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: LIGHT.cream,
    // Lock the whole shell to viewport size so scrolling happens INSIDE the
    // main content pane, not on the document. Sidebar stays put on every page.
    ...(Platform.OS === 'web'
      ? ({ height: '100vh', overflow: 'hidden' } as any)
      : { minHeight: '100%' as any }),
  },

  // ── Sidebar ───────────────────────────────────────────────
  sidebar: {
    width: SIDEBAR_WIDTH,
    backgroundColor: LIGHT.sidebar,
    paddingVertical: 22,
    paddingHorizontal: 14,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.04)',
    justifyContent: 'space-between',
    ...(Platform.OS === 'web'
      ? ({ position: 'sticky' as any, top: 0, height: '100vh' as any } as any)
      : null),
  },
  sidebarBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 8,
    paddingBottom: 26,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: LIGHT.sidebarLine,
  },
  logoMark: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: 'rgba(212,168,83,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(212,168,83,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  logoMarkLetter: {
    fontFamily: WEB_FONTS.heading,
    fontSize: 16,
    color: LIGHT.gold,
    letterSpacing: -0.3,
    lineHeight: 20,
  },
  logoMarkDot: {
    position: 'absolute', bottom: 4, right: 4,
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: LIGHT.gold,
  },
  brandTitle: {
    fontFamily: WEB_FONTS.heading,
    color: '#fff',
    fontSize: 14,
    letterSpacing: -0.2,
  },
  brandSub: {
    fontFamily: WEB_FONTS.body,
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginTop: 2,
    letterSpacing: 0,
  },

  sidebarSection: { marginBottom: 18 },
  sidebarSectionLabel: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 10,
    color: 'rgba(255,255,255,0.35)',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 12,
    marginBottom: 6,
  },
  navGroup: { gap: 2 },

  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    position: 'relative',
    ...(Platform.OS === 'web' ? ({ transitionDuration: '150ms' } as any) : null),
  },
  navItemHover: { backgroundColor: LIGHT.sidebarHover },
  navItemPressed: { backgroundColor: LIGHT.sidebarHover },
  navItemActive: { backgroundColor: LIGHT.sidebarActive },
  navStripe: {
    position: 'absolute', left: -14, top: 6, bottom: 6, width: 2,
    backgroundColor: LIGHT.gold, borderTopRightRadius: 2, borderBottomRightRadius: 2,
  },
  navLabel: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 0,
  },
  navLabelActive: { color: '#fff' },

  // ── User footer ───────────────────────────────────────────
  sidebarFooter: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: LIGHT.sidebarLine,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  userAvatar: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: 'rgba(212,168,83,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(212,168,83,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInitials: {
    fontFamily: WEB_FONTS.heading,
    fontSize: 13,
    color: LIGHT.gold,
    letterSpacing: -0.2,
    lineHeight: 16,
  },
  userName: {
    fontFamily: WEB_FONTS.subheading,
    fontSize: 13,
    color: '#fff',
  },
  userRole: {
    fontFamily: WEB_FONTS.body,
    fontSize: 10,
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  signOut: {
    width: 30, height: 30, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  signOutHover: { backgroundColor: 'rgba(255,255,255,0.06)' },

  // ── Main content ──────────────────────────────────────────
  main: {
    flex: 1,
    backgroundColor: LIGHT.cream,
  },
  mainContent: {
    paddingHorizontal: 44,
    paddingTop: 36,
    paddingBottom: 24,
    maxWidth: 1320,
    width: '100%',
    alignSelf: 'center',
  },
});
