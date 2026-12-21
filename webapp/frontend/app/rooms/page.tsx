import { RoomBrowser } from '@/components/india/room-browser'
export default async function RoomsPage({ searchParams }: { searchParams: Promise<{ city?: string }> }) {
  const { city = '' } = await searchParams
  return <RoomBrowser key={city} initialCity={city.slice(0, 80)} />
}
