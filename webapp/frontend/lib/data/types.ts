export interface Listing {
  id: string
  title: string
  description: string
  type: "pg" | "flat" | "hostel" | "room"
  forGender: "boys" | "girls" | "any"
  occupancy: "single" | "double" | "triple" | "dorm"
  city: string
  area: string
  landmark: string
  rent: number
  deposit: number
  includesFood: boolean
  electricityType: "included" | "extra"
  amenities: string[]
  imageUrls: string[]
  ownerName: string
  ownerPhone: string
  ownerWhatsapp?: string
  status: "pending" | "approved" | "hidden"
  createdAt: string
  ownerId?: string
  isAvailable: boolean
  isVerified: boolean
  views: number
}

export interface MockUser {
  phone: string
  name: string
  city: string
  userType: "landlord" | "student"
  college?: string
  course?: string
}
