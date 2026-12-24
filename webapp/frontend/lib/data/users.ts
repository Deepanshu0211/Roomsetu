import type { MockUser } from "./types"

// Demo user directory without hardcoded OTPs; OTP codes are generated per request on the server.
export const mockUsers: MockUser[] = [
  { phone: "+919876543210", name: "Rajesh Kumar", city: "Prayagraj", userType: "landlord" },
  { phone: "+919876543211", name: "Sunita Devi", city: "Prayagraj", userType: "landlord" },
  { phone: "+919999999999", name: "Demo Landlord", city: "Delhi", userType: "landlord" },
  {
    phone: "+919111111111",
    name: "Rahul Verma",
    city: "Prayagraj",
    userType: "student",
    college: "IIIT Allahabad",
    course: "B.Tech CSE",
  },
  {
    phone: "+919222222222",
    name: "Priya Singh",
    city: "Delhi",
    userType: "student",
    college: "Delhi University",
    course: "B.Com Honours",
  },
  {
    phone: "+919333333333",
    name: "Amit Patel",
    city: "Kota",
    userType: "student",
    college: "Allen Career Institute",
    course: "IIT-JEE Prep",
  },
]
