export interface Game {
  id: string;
  title: string;
  description: string;
  cover_image_url: string;
  release_year: number | null;
  created_at: string;
  updated_at: string;
}

export interface GameImage {
  id: string;
  game_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
}

export interface GameVideo {
  id: string;
  game_id: string;
  youtube_url: string;
  title: string | null;
  sort_order: number;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  created_at: string;
}

export interface GameTag {
  game_id: string;
  tag_id: string;
}

export interface Rating {
  id: string;
  game_id: string;
  score: number; // 0-5
  created_at: string;
}

// Computed type for display
export interface GameWithDetails extends Game {
  tags: Tag[];
  average_rating: number;
  rating_count: number;
  images: GameImage[];
  videos: GameVideo[];
}

// Supabase Database type (for type-safe client)
export interface Database {
  public: {
    Tables: {
      games: {
        Row: Game;
        Insert: Omit<Game, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Game, 'id' | 'created_at' | 'updated_at'>>;
      };
      game_images: {
        Row: GameImage;
        Insert: Omit<GameImage, 'id' | 'created_at'>;
        Update: Partial<Omit<GameImage, 'id' | 'created_at'>>;
      };
      game_videos: {
        Row: GameVideo;
        Insert: Omit<GameVideo, 'id' | 'created_at'>;
        Update: Partial<Omit<GameVideo, 'id' | 'created_at'>>;
      };
      tags: {
        Row: Tag;
        Insert: Omit<Tag, 'id' | 'created_at'>;
        Update: Partial<Omit<Tag, 'id' | 'created_at'>>;
      };
      game_tags: {
        Row: GameTag;
        Insert: GameTag;
        Update: Partial<GameTag>;
      };
      ratings: {
        Row: Rating;
        Insert: Omit<Rating, 'id' | 'created_at'>;
        Update: Partial<Omit<Rating, 'id' | 'created_at'>>;
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
