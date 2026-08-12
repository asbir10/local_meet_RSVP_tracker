export interface User {
  id: number;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface Meetup {
  id: number;
  title: string;
  description: string;
  category_id: number | null;
  category_name: string | null;
  created_by: number;
  creator_name: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location_name: string;
  address: string;
  capacity: number;
  status: 'PUBLISHED' | 'CANCELLED' | 'COMPLETED';
  going_count: number;
  maybe_count: number;
  declined_count: number;
}

export interface Category {
  id: number;
  name: string;
}

export interface Attendee {
  id: number;
  name: string;
  status: 'GOING' | 'MAYBE' | 'DECLINED';
}
