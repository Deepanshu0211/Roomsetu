// Barrel export preserving backward compatibility for all existing "@/lib/data" imports.
export type { Listing, MockUser } from "./data/types"
export { mockUsers } from "./data/users"
export { cities, allCities, getAreasForCity, areas } from "./data/cities"
export { amenities } from "./data/amenities"
export { demoListings } from "./data/listings"
