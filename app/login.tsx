import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Image, KeyboardAvoidingView, Platform, ScrollView, Animated, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '@/context/AppContext';
import { COLORS, FONTS } from '@/constants/theme';

const { height } = Dimensions.get('window');

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const { signInWithPassword } = useApp();

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleLogin = async () => {
    const trimmed = email.trim();
    if (!trimmed.includes('@')) { setError('Enter a valid email.'); shake(); return; }
    if (password.length < 1)    { setError('Enter your password.'); shake(); return; }

    setSubmitting(true);
    setError('');
    const { error: err } = await signInWithPassword(trimmed, password);
    setSubmitting(false);

    if (err) {
      setError(err);
      shake();
    }
    // On success the auth listener in AppContext will load the profile and
    // the root layout will route the user to /(tabs).
  };

  return (
    <LinearGradient
      colors={[COLORS.navyDeep, COLORS.navy, COLORS.navyMid]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.accentCircle1} />
      <View style={styles.accentCircle2} />
      <View style={styles.accentLine} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandSection}>
            <View style={styles.logoContainer}>
              <Image
                source={{ uri: 'https://leasideelitesc.com/logo.png' }}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.clubName}>LEASIDE ELITE{'\n'}CONNECT</Text>
            <View style={styles.taglineRow}>
              <View style={styles.taglineDivider} />
              <Text style={styles.tagline}>MIDTOWN TORONTO · MEMBER PORTAL</Text>
              <View style={styles.taglineDivider} />
            </View>
          </View>

          <Animated.View style={[styles.card, { transform: [{ translateX: shakeAnim }] }]}>
            <Text style={styles.cardTitle}>SIGN IN</Text>
            <Text style={styles.cardSubtitle}>Use the email and password for your account.</Text>

            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={COLORS.textDim}
                value={email}
                onChangeText={(t) => { setEmail(t); setError(''); }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
              />
            </View>

            <View style={[styles.inputContainer, { marginTop: 10 }]}>
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor={COLORS.textDim}
                value={password}
                onChangeText={(t) => { setPassword(t); setError(''); }}
                secureTextEntry
                returnKeyType="go"
                onSubmitEditing={handleLogin}
              />
            </View>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <TouchableOpacity
              style={[styles.button, submitting && styles.buttonLoading]}
              onPress={handleLogin}
              activeOpacity={0.85}
              disabled={submitting}
            >
              <LinearGradient
                colors={[COLORS.goldLight, COLORS.gold, COLORS.goldDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <Text style={styles.buttonText}>{submitting ? 'SIGNING IN...' : 'SIGN IN'}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.hintText}>
              New here? Use the signup link your admin sent you.
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  keyboardView: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 60 },

  accentCircle1: {
    position: 'absolute', top: -80, right: -80,
    width: 280, height: 280, borderRadius: 140,
    borderWidth: 1, borderColor: 'rgba(212,168,83,0.12)',
  },
  accentCircle2: {
    position: 'absolute', bottom: 60, left: -100,
    width: 320, height: 320, borderRadius: 160,
    borderWidth: 1, borderColor: 'rgba(212,168,83,0.08)',
  },
  accentLine: {
    position: 'absolute', top: height * 0.35,
    left: 0, right: 0, height: 1,
    backgroundColor: 'rgba(212,168,83,0.06)',
  },

  brandSection: { alignItems: 'center', marginBottom: 40 },
  logoContainer: {
    width: 110, height: 110,
    borderRadius: 55,
    borderWidth: 2, borderColor: COLORS.gold,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 24, overflow: 'hidden',
    backgroundColor: 'rgba(212,168,83,0.05)',
  },
  logo: { width: 100, height: 100 },
  clubName: {
    fontFamily: FONTS.display, fontSize: 42, letterSpacing: 4,
    color: COLORS.white, textAlign: 'center', lineHeight: 44,
  },
  taglineRow: { flexDirection: 'row', alignItems: 'center', marginTop: 16, gap: 10 },
  taglineDivider: { flex: 1, height: 1, backgroundColor: COLORS.gold, opacity: 0.4 },
  tagline: {
    fontFamily: FONTS.body, fontSize: 9, letterSpacing: 1.5,
    color: COLORS.gold, textAlign: 'center',
  },

  card: {
    width: '100%', maxWidth: 440,
    backgroundColor: COLORS.navyCard, borderRadius: 16,
    borderWidth: 1, borderColor: COLORS.border, padding: 28,
  },
  cardTitle: {
    fontFamily: FONTS.display, fontSize: 26, letterSpacing: 3,
    color: COLORS.white, marginBottom: 6,
  },
  cardSubtitle: {
    fontFamily: FONTS.body, fontSize: 13,
    color: COLORS.textMuted, marginBottom: 24, lineHeight: 18,
  },

  inputContainer: {
    borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  input: {
    fontFamily: FONTS.bodyMedium, fontSize: 15, color: COLORS.white,
    padding: 14, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null),
  },
  errorText: {
    fontFamily: FONTS.body, fontSize: 12, color: COLORS.danger,
    textAlign: 'center', marginTop: 12,
  },

  button: { borderRadius: 10, overflow: 'hidden', marginTop: 16 },
  buttonLoading: { opacity: 0.7 },
  buttonGradient: { paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  buttonText: {
    fontFamily: FONTS.display, fontSize: 18, letterSpacing: 3, color: COLORS.navy,
  },

  hintText: {
    fontFamily: FONTS.body, fontSize: 11, color: COLORS.textDim,
    textAlign: 'center', marginTop: 20, lineHeight: 18,
  },
});
