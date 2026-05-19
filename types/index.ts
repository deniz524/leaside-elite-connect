export type Role = 'parent' | 'coach' | 'head_coach' | 'admin';

export type RsvpStatus = 'going' | 'not_going' | 'maybe';

export interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  earnedAt: string;
}

export interface PlayerStats {
  gamesPlayed: number;
  attendance: number;
  goals: number;
  assists: number;
  effortRating: number;
  skillsAssessed: number;
}

export interface FifaAttributes {
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
}

export interface Player {
  id: string;
  name: string;
  firstName: string;
  jerseyNumber: number;
  photo?: string;
  teamId: string;
  parentId?: string;
  stats: PlayerStats;
  attributes: FifaAttributes;
  badges: Badge[];
  points: number;
  position?: string;
}

export interface Team {
  id: string;
  name: string;
  ageGroup: string;
  coachId: string;
}

export interface Event {
  id: string;
  teamId: string;
  type: 'practice' | 'game';
  title: string;
  date: string;
  time: string;
  location: string;
  opponent?: string;
  rsvps: Record<string, RsvpStatus>;
}

export interface Message {
  id: string;
  teamId: string;
  senderId: string;
  senderName: string;
  senderRole: Role;
  text: string;
  timestamp: string;
  avatar?: string;
}

export interface FeedItem {
  id: string;
  title: string;
  excerpt: string;
  coverImage: string;
  publishedAt: string;
  readTime: number;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  playerId?: string;
  teamId?: string;
  avatar: string;
  inviteCode: string;
  createdAt?: string;
}
