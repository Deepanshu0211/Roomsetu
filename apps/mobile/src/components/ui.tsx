import React, { type ReactNode, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'

export const colors = {
  bg: '#FAFAF8', paper: '#FFFFFF', ink: '#111827', muted: '#596274',
  accent: '#87C334', accentText: '#467509', soft: '#EEF7DE', sage: '#EAF4D9', line: '#E2E5DB',
}
const menuRoutes = [
  { label: 'Home', route: '/' }, { label: 'Browse', route: '/india' },
  { label: 'Match', route: '/india/match' }, { label: 'Flatmates', route: '/india/roommates' },
  { label: 'List Property', route: '/india/new' }, { label: 'Profile', route: '/settings' },
] as const

export function Screen({ children, back = false, title = 'Roomsetu', scroll = true }: {
  children: ReactNode; back?: boolean; title?: string; scroll?: boolean
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <SafeAreaView style={s.safe}>
    <StatusBar style="dark" />
    <View style={s.header}>
      {back && <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={s.back}><Text style={s.backText}>‹</Text></Pressable>}
      <View style={s.logo}><Text style={s.logoText}>R</Text></View>
      <View style={{ flex: 1 }}><Text style={s.brand}>RoomSetu</Text>
        <Text style={s.brandCaption}>{title === 'Roomsetu' ? 'FIND ROOMS IN MINUTES' : title.toUpperCase()}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Open navigation menu" onPress={() => setMenuOpen(true)} style={s.menuButton}>
        <Text style={s.menuText}>☰</Text>
      </Pressable>
    </View>
    <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
      <View style={s.overlay}>
        <Pressable accessibilityLabel="Close menu" style={StyleSheet.absoluteFill} onPress={() => setMenuOpen(false)} />
        <View style={s.menuPanel}>
          <View style={s.row}><Text style={[s.heading, { flex: 1 }]}>Navigation</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close menu" style={s.menuButton} onPress={() => setMenuOpen(false)}><Text style={s.menuText}>×</Text></Pressable></View>
          {menuRoutes.map(item => <Pressable key={item.route} accessibilityRole="button" style={s.choice}
            onPress={() => { setMenuOpen(false); router.navigate(item.route) }}>
            <Text style={[s.choiceText, { flex: 1 }]}>{item.label}</Text><Text style={s.choiceText}>›</Text>
          </Pressable>)}
        </View>
      </View>
    </Modal>
    {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>{children}</ScrollView>
      : <View style={s.flex}>{children}</View>}
  </SafeAreaView>
}
export function Heading({ children }: { children: ReactNode }) { return <Text style={s.heading}>{children}</Text> }
export function Muted({ children }: { children: ReactNode }) { return <Text style={s.muted}>{children}</Text> }
export function Button({ label, onPress, secondary = false, disabled = false }: {
  label: string; onPress: () => void; secondary?: boolean; disabled?: boolean
}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.button, secondary && s.secondary, (pressed || disabled) && { opacity: 0.6 }]}>
    <Text style={[s.buttonText, { color: colors.ink }]}>{label}</Text>
  </Pressable>
}
export function Choice({ label, selected, onPress, detail }: {
  label: string; selected: boolean; onPress: () => void; detail?: string
}) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={[s.choice, selected && { backgroundColor: colors.sage, borderColor: '#879D79' }]}>
    <View style={{ flex: 1 }}><Text style={s.choiceText}>{label}</Text>{detail && <Text style={s.muted}>{detail}</Text>}</View>
    <Text style={s.choiceText}>{selected ? '✓' : '○'}</Text>
  </Pressable>
}
export function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor={colors.muted} {...props} style={[s.input, props.style]} />
}
export function Label({ children }: { children: ReactNode }) { return <Text style={s.label}>{children}</Text> }
export function Chip({ children }: { children: ReactNode }) {
  return <View style={s.chip}><Text style={s.chipText}>{children}</Text></View>
}
// A simple touch slider with accessible increment/decrement actions.
export function Range({ value, min, max, step, onChange }: {
  value: number; min: number; max: number; step: number; onChange: (v: number) => void
}) {
  const [width, setWidth] = useState(1)
  const fraction = Math.max(0, Math.min(1, (value - min) / (max - min)))
  const change = (v: number) => onChange(Math.max(min, Math.min(max, v)))
  return <View style={s.row}>
    <Pressable accessibilityRole="adjustable" accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={e => change(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      onTouchMove={e => change(min + Math.round((e.nativeEvent.locationX / width) * (max - min) / step) * step)}
      onPress={e => change(min + Math.round((e.nativeEvent.locationX / width) * (max - min) / step) * step)}
      style={s.trackTouch}>
      <View pointerEvents="none" style={s.track}><View style={[s.fill, { width: `${fraction * 100}%` }]} /></View>
    </Pressable>
    <Text style={s.choiceText}>{value}</Text>
  </View>
}
export const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg }, flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 10, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: colors.paper },
  logo: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  logoText: { color: colors.ink, fontSize: 20, fontWeight: '900' },
  brand: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -1 },
  brandCaption: { color: colors.accentText, fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  menuButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  menuText: { color: colors.ink, fontSize: 23, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(17,24,39,0.35)', justifyContent: 'center', padding: 22 },
  menuPanel: { backgroundColor: colors.paper, borderRadius: 24, padding: 16, gap: 8 },
  city: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  back: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  backText: { fontSize: 38, color: colors.ink, lineHeight: 42 },
  body: { padding: 20, gap: 12, paddingBottom: 32 },
  heading: { fontSize: 29, fontWeight: '800', color: colors.ink, letterSpacing: -1, lineHeight: 35 },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  button: { minHeight: 52, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '700' },
  choice: { minHeight: 58, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 10 },
  choiceText: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  input: { minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.paper, color: colors.ink, fontSize: 16 },
  label: { color: colors.ink, fontSize: 15, fontWeight: '700', marginTop: 4 },
  chip: { backgroundColor: colors.sage, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  chipText: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  trackTouch: { flex: 1, height: 44, justifyContent: 'center' },
  track: { height: 8, borderRadius: 8, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.accent },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  roomCard: { backgroundColor: colors.paper, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  roomImage: { width: '100%', aspectRatio: 1.6, backgroundColor: colors.soft },
  cardBadges: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6 },
  typeBadge: { backgroundColor: colors.accent, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  lightBadge: { backgroundColor: colors.paper, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  badgeText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  priceBadge: { position: 'absolute', bottom: 12, left: 12, flexDirection: 'row', alignItems: 'baseline', backgroundColor: colors.paper, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  priceText: { color: colors.ink, fontSize: 19, fontWeight: '900' },
  cardTitle: { color: colors.ink, fontSize: 20, fontWeight: '800' },
  cardLink: { color: colors.accentText, fontSize: 14, fontWeight: '700', textAlign: 'right' },
  eyebrow: { color: colors.accentText, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
})
