import { Stack } from 'expo-router'
import { StoreProvider } from '../lib/store'
import { ErrorBoundary } from '../components/error-boundary'

export default function Layout() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
      </StoreProvider>
    </ErrorBoundary>
  )
}
