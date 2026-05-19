import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, Pressable, Image, ActivityIndicator,
  ScrollView, Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { FONTS, LIGHT } from '@/constants/theme';
import {
  loadAllTeams, signupParentWithPlayer, uploadPlayerPhoto,
} from '@/lib/queries';
import type { Team } from '@/types';

export default function JoinScreen() {
  const router = useRouter();

  const [teams, setTeams] = useState<Team[]>([]);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [parentName, setParentName] = useState('');
  const [childFirstName, setChildFirstName] = useState('');
  const [childLastName, setChildLastName] = useState('');
  const [jersey, setJersey] = useState('');
  const [position, setPosition] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const ts = await loadAllTeams();
      setTeams(ts);
      if (ts.length > 0) setSelectedTeamId(ts[0].id);
      setLoadingTeams(false);
    })();
  }, []);

  function handlePhotoPick(e: any) {
    const file: File | undefined = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function handleSubmit() {
    setError(null);
    if (!email.trim().includes('@')) return setError('Please enter a valid email.');
    if (password.length < 6)         return setError('Password must be at least 6 characters.');
    if (!parentName.trim())          return setError('Please enter your full name.');
    if (!childFirstName.trim() || !childLastName.trim())
      return setError("Please enter your child's full name.");
    if (!selectedTeamId)             return setError('Please pick a team.');

    setSubmitting(true);
    try {
      let photoUrl: string | null = null;
      if (photoFile) {
        photoUrl = await uploadPlayerPhoto(
          photoFile,
          photoFile.name.replace(/\s+/g, '_'),
        );
      }

      const { error: err } = await signupParentWithPlayer({
        email:           email.trim(),
        password,
        parentFullName:  parentName.trim(),
        childFullName:   `${childFirstName.trim()} ${childLastName.trim()}`,
        childFirstName:  childFirstName.trim(),
        childJersey:     jersey ? parseInt(jersey, 10) : null,
        childPosition:   position.trim() || null,
        childPhotoUrl:   photoUrl,
        teamId:          selectedTeamId,
      });
      if (err) { setError(err); return; }

      setDone(true);
      setTimeout(() => router.replace('/(tabs)'), 1200);
    } catch (e: any) {
      setError(e.message ?? 'Signup failed. Try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <View style={styles.card}>
          <Ionicons name="checkmark-circle" size={32} color={LIGHT.emeraldFg} />
          <Text style={styles.title}>You're in!</Text>
          <Text style={styles.subtitle}>Taking you to your dashboard…</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <View style={styles.eyebrowRow}>
          <View style={styles.eyebrowDash} />
          <Text style={styles.eyebrow}>LEASIDE ELITE · MEMBER PORTAL</Text>
        </View>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>
          Set up your login, add your player, and pick a team. Takes about a minute.
        </Text>

        <View style={{ height: 18 }} />

        {/* ── Login ── */}
        <Text style={styles.sectionLabel}>YOUR LOGIN</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={LIGHT.inkDim}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="At least 6 characters"
              placeholderTextColor={LIGHT.inkDim}
              secureTextEntry
              style={styles.input}
            />
          </View>
        </View>

        <View style={{ height: 18 }} />

        {/* ── Parent ── */}
        <Text style={styles.sectionLabel}>YOUR NAME</Text>
        <Text style={styles.label}>Full name</Text>
        <TextInput
          value={parentName}
          onChangeText={setParentName}
          placeholder="e.g. Sarah Williams"
          placeholderTextColor={LIGHT.inkDim}
          style={styles.input}
        />

        <View style={{ height: 18 }} />

        {/* ── Child ── */}
        <Text style={styles.sectionLabel}>YOUR CHILD</Text>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>First name</Text>
            <TextInput
              value={childFirstName}
              onChangeText={setChildFirstName}
              placeholder="Liam"
              placeholderTextColor={LIGHT.inkDim}
              style={styles.input}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Last name</Text>
            <TextInput
              value={childLastName}
              onChangeText={setChildLastName}
              placeholder="Chen"
              placeholderTextColor={LIGHT.inkDim}
              style={styles.input}
            />
          </View>
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Jersey # (optional)</Text>
            <TextInput
              value={jersey}
              onChangeText={(t) => setJersey(t.replace(/[^0-9]/g, ''))}
              placeholder="7"
              placeholderTextColor={LIGHT.inkDim}
              keyboardType="number-pad"
              style={styles.input}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Position (optional)</Text>
            <TextInput
              value={position}
              onChangeText={setPosition}
              placeholder="Midfielder"
              placeholderTextColor={LIGHT.inkDim}
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.label}>Team</Text>
        {loadingTeams ? (
          <ActivityIndicator color={LIGHT.gold} />
        ) : teams.length === 0 ? (
          <View style={[styles.input, styles.inputReadonly]}>
            <Text style={[styles.inputValue, { color: LIGHT.coralFg }]}>
              No teams set up yet — your admin needs to create one before parents can join.
            </Text>
          </View>
        ) : (
          <View style={styles.teamGrid}>
            {teams.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setSelectedTeamId(t.id)}
                style={({ hovered }: any) => [
                  styles.teamChip,
                  hovered && styles.teamChipHover,
                  selectedTeamId === t.id && styles.teamChipActive,
                ]}
              >
                <Text style={[styles.teamChipText, selectedTeamId === t.id && styles.teamChipTextActive]}>
                  {t.name}
                </Text>
                <Text style={[styles.teamChipSub, selectedTeamId === t.id && styles.teamChipSubActive]}>
                  {t.ageGroup}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={{ height: 18 }} />

        <Text style={styles.label}>Player photo (optional)</Text>
        <View style={styles.photoRow}>
          <View style={styles.photoPreview}>
            {photoPreview ? (
              <Image source={{ uri: photoPreview }} style={styles.photoImg} />
            ) : (
              <Ionicons name="person-outline" size={30} color={LIGHT.inkDim} />
            )}
          </View>
          {Platform.OS === 'web' ? (
            <View style={{ flex: 1 }}>
              {/* @ts-ignore — raw HTML input is fine on react-native-web */}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoPick}
                style={{
                  fontFamily: FONTS.body, fontSize: 13, color: LIGHT.inkSoft,
                } as any}
              />
              <Text style={styles.hint}>JPG or PNG, a few MB max.</Text>
            </View>
          ) : (
            <Text style={styles.hint}>Photo upload coming to mobile soon.</Text>
          )}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          onPress={handleSubmit}
          disabled={submitting || loadingTeams || teams.length === 0}
          style={({ hovered }: any) => [
            styles.primaryBtn,
            hovered && styles.primaryBtnHover,
            (submitting || teams.length === 0) && { opacity: 0.6 },
          ]}
        >
          <Text style={styles.primaryBtnText}>
            {submitting ? 'Creating account…' : 'Create account'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1, minHeight: '100%' as any,
    backgroundColor: LIGHT.cream,
    alignItems: 'center',
    paddingVertical: 48, paddingHorizontal: 24,
  },
  card: {
    width: '100%', maxWidth: 600,
    backgroundColor: LIGHT.paper,
    borderRadius: 18,
    borderWidth: 1, borderColor: LIGHT.hairline,
    padding: 32,
  },

  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  eyebrowDash: { width: 18, height: 1, backgroundColor: LIGHT.goldDeep },
  eyebrow: {
    fontFamily: FONTS.bodyMedium, fontSize: 10,
    letterSpacing: 0.8, color: LIGHT.goldDeep, textTransform: 'uppercase',
  },
  title: {
    fontFamily: FONTS.bodyBold, fontSize: 26,
    color: LIGHT.ink, letterSpacing: -0.4, lineHeight: 32,
  },
  subtitle: {
    fontFamily: FONTS.body, fontSize: 14,
    color: LIGHT.inkMuted, marginTop: 8, lineHeight: 20,
  },
  sectionLabel: {
    fontFamily: FONTS.bodyBold, fontSize: 11, letterSpacing: 0.8,
    color: LIGHT.inkMuted, textTransform: 'uppercase', marginBottom: 10,
  },

  label: {
    fontFamily: FONTS.bodyMedium, fontSize: 12,
    color: LIGHT.inkSoft, marginBottom: 6, marginTop: 10,
  },
  input: {
    backgroundColor: LIGHT.paperWarm,
    borderWidth: 1, borderColor: LIGHT.hairline,
    borderRadius: 10, padding: 12,
    fontFamily: FONTS.body, fontSize: 14, color: LIGHT.ink,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  inputReadonly: {
    backgroundColor: LIGHT.creamSoft, borderColor: LIGHT.hairlineSoft, paddingVertical: 14,
  },
  inputValue: { fontFamily: FONTS.bodyMedium, fontSize: 14, color: LIGHT.inkSoft },

  row: { flexDirection: 'row', gap: 12 },

  teamGrid: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 6 },
  teamChip: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 10, borderWidth: 1, borderColor: LIGHT.hairline,
    backgroundColor: LIGHT.paper, alignItems: 'flex-start', minWidth: 120,
  },
  teamChipHover: { borderColor: LIGHT.goldDeep, backgroundColor: LIGHT.creamSoft },
  teamChipActive: { borderColor: LIGHT.ink, backgroundColor: LIGHT.ink },
  teamChipText: { fontFamily: FONTS.bodyBold, fontSize: 14, color: LIGHT.ink },
  teamChipTextActive: { color: '#fff' },
  teamChipSub: { fontFamily: FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 2 },
  teamChipSubActive: { color: 'rgba(255,255,255,0.6)' },

  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 6 },
  photoPreview: {
    width: 64, height: 64, borderRadius: 16,
    borderWidth: 1, borderColor: LIGHT.hairline,
    backgroundColor: LIGHT.creamSoft,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  photoImg: { width: 64, height: 64 },
  hint: { fontFamily: FONTS.body, fontSize: 11, color: LIGHT.inkMuted, marginTop: 6 },

  error: { fontFamily: FONTS.body, fontSize: 13, color: LIGHT.coralFg, marginTop: 14 },

  primaryBtn: {
    backgroundColor: LIGHT.ink,
    paddingVertical: 14, borderRadius: 10,
    alignItems: 'center', marginTop: 22,
  },
  primaryBtnHover: { backgroundColor: '#1a2d48' },
  primaryBtnText: {
    fontFamily: FONTS.bodyBold, fontSize: 14, color: '#fff', letterSpacing: 0.2,
  },
});
