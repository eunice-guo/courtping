export type Court = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  total_spots: number;
  dwell_minutes: number;
  created_at?: string;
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

export const DEFAULT_RADIUS_M = 50;
export const DEFAULT_TOTAL_SPOTS = 4;

export const COURTS_SEED: Omit<Court, "id">[] = [
  {
    name: "Murray Park",
    address: "10-38 45th Ave, Long Island City, NY 11101",
    latitude: 40.7473657,
    longitude: -73.9494891,
    radius_meters: 50,
    total_spots: 4,
    dwell_minutes: 15,
  },
  {
    name: "Hunters Point Park",
    address: "48-21 5th St, Long Island City, NY 11101",
    latitude: 40.7439920,
    longitude: -73.9559900,
    radius_meters: 50,
    total_spots: 4,
    dwell_minutes: 15,
  },
];
