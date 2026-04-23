export type Court = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  total_spots: number;
  dwell_minutes: number;
};

export type Session = {
  id: string;
  user_id: string;
  court_id: string;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
  created_at: string;
};

export type Profile = {
  id: string;
  display_name: string | null;
  created_at: string;
};

export const MURRAY_PARK = {
  id: "murray-park",
  name: "Murray Park",
  address: "10-38 45th Ave, Long Island City, NY 11101",
  latitude: 40.7473657,
  longitude: -73.9494891,
  radius_meters: 50,
  total_spots: 4,
  dwell_minutes: 15,
} as const;
