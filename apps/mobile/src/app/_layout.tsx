import { Stack } from 'expo-router'
import { StoreProvider } from '../lib/store'

export default function Layout() {
  return <StoreProvider><Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} /></StoreProvider>
}
