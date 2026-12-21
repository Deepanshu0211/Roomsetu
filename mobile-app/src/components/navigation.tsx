import { router, usePathname } from 'expo-router'
import { Alert, Pressable, Text, View } from 'react-native'
import { colors, s } from './ui'
import { useStore } from '../lib/store'

export function Navigation() {
  const path = usePathname()
  return <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, padding: 6, gap: 4 }}>
    {([['/discover', 'Discover'], ['/matches', 'Matches'], ['/settings', 'Profile']] as const).map(([url, label]) =>
      <Pressable key={url} accessibilityRole="button" accessibilityState={{ selected: path === url }} onPress={() => router.replace(url)}
        style={{ flex: 1, minHeight: 48, borderRadius: 24, backgroundColor: path === url ? colors.accent : colors.paper, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontWeight: '700', color: path === url ? colors.ink : colors.muted }}>{label}</Text>
      </Pressable>)}
  </View>
}
export function SafetyActions({ id }: { id: string }) {
  const { update } = useStore()
  const block = () => Alert.alert('Block this profile?', 'It will disappear from your local discovery and matches.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Block', style: 'destructive', onPress: () => update(s => ({ ...s, blocked: [...s.blocked, id] })) },
  ])
  const report = (reason: string) => update(s => ({ ...s, reports: [...s.reports, { id, reason }] }))
  return <View style={s.row}>
    <Pressable accessibilityRole="button" onPress={() => Alert.alert('Report profile', 'Choose a reason for this demo report.', [
      { text: 'Cancel', style: 'cancel' }, { text: 'Misleading listing', onPress: () => report('Misleading listing') },
      { text: 'Inappropriate behavior', onPress: () => report('Inappropriate behavior') },
    ])} style={{ paddingVertical: 12 }}><Text style={s.muted}>Report</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={block} style={{ paddingVertical: 12 }}><Text style={s.muted}>Block</Text></Pressable>
  </View>
}
