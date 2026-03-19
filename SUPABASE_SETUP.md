# Supabase Setup Guide

## Step 1: Create a Supabase Account

1. Go to [https://supabase.com](https://supabase.com)
2. Click "Start your project" and sign up (you can use GitHub login)
3. Create a new project:
   - Give it a name (e.g., "giantess-videogames")
   - Set a strong database password (save it somewhere safe!)
   - Choose a region close to you
4. Wait for the project to finish setting up (takes ~2 minutes)

## Step 2: Get Your API Keys

1. In your Supabase project dashboard, go to **Settings** > **API**
2. Copy these two values:
   - **Project URL** (looks like `https://xxxxx.supabase.co`)
   - **anon public key** (the long string under "Project API keys")
3. Create a `.env.local` file in your project root (copy from `.env.local.example`):

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

## Step 3: Create the Database Tables

1. In Supabase dashboard, go to **SQL Editor**
2. Click "New query"
3. Paste the following SQL and click **Run**:

```sql
-- ============================================
-- GIANTESS IN VIDEOGAMES - DATABASE SCHEMA
-- ============================================

-- Games table
CREATE TABLE games (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT NOT NULL DEFAULT '',
  release_year INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tags table
CREATE TABLE tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Game-Tag relationship (many-to-many)
CREATE TABLE game_tags (
  game_id UUID REFERENCES games(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY (game_id, tag_id)
);

-- Additional game images
CREATE TABLE game_images (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id UUID REFERENCES games(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- YouTube videos
CREATE TABLE game_videos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id UUID REFERENCES games(id) ON DELETE CASCADE NOT NULL,
  youtube_url TEXT NOT NULL,
  title TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ratings
CREATE TABLE ratings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id UUID REFERENCES games(id) ON DELETE CASCADE NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 5),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster rating lookups
CREATE INDEX idx_ratings_game_id ON ratings(game_id);
CREATE INDEX idx_game_tags_game_id ON game_tags(game_id);
CREATE INDEX idx_game_tags_tag_id ON game_tags(tag_id);
CREATE INDEX idx_game_images_game_id ON game_images(game_id);
CREATE INDEX idx_game_videos_game_id ON game_videos(game_id);

-- Auto-update updated_at on games
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER games_updated_at
  BEFORE UPDATE ON games
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
```

## Step 4: Set Up Row Level Security (RLS)

Still in the SQL Editor, run this second query:

```sql
-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;

-- Everyone can READ everything
CREATE POLICY "Anyone can view games" ON games FOR SELECT USING (true);
CREATE POLICY "Anyone can view tags" ON tags FOR SELECT USING (true);
CREATE POLICY "Anyone can view game_tags" ON game_tags FOR SELECT USING (true);
CREATE POLICY "Anyone can view game_images" ON game_images FOR SELECT USING (true);
CREATE POLICY "Anyone can view game_videos" ON game_videos FOR SELECT USING (true);
CREATE POLICY "Anyone can view ratings" ON ratings FOR SELECT USING (true);

-- Anyone can add ratings (no auth required for voting)
CREATE POLICY "Anyone can rate" ON ratings FOR INSERT WITH CHECK (true);

-- Only authenticated users (you) can INSERT/UPDATE/DELETE games and related data
CREATE POLICY "Auth users can insert games" ON games FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update games" ON games FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth users can delete games" ON games FOR DELETE TO authenticated USING (true);

CREATE POLICY "Auth users can insert tags" ON tags FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update tags" ON tags FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth users can delete tags" ON tags FOR DELETE TO authenticated USING (true);

CREATE POLICY "Auth users can manage game_tags" ON game_tags FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can delete game_tags" ON game_tags FOR DELETE TO authenticated USING (true);

CREATE POLICY "Auth users can manage game_images" ON game_images FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can delete game_images" ON game_images FOR DELETE TO authenticated USING (true);

CREATE POLICY "Auth users can manage game_videos" ON game_videos FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can delete game_videos" ON game_videos FOR DELETE TO authenticated USING (true);
```

## Step 5: Create Your Admin User

1. In Supabase dashboard, go to **Authentication** > **Users**
2. Click **Add User** > **Create New User**
3. Enter your email and a password
4. Check "Auto Confirm User"
5. Click **Create User**

This is the email/password you'll use to log into the admin panel on your site.

## Step 6: Run the App Locally

```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000) and you should see the site!

Go to [http://localhost:3000/admin](http://localhost:3000/admin) to log in and start adding games.

## Deploying to Vercel

1. Push your code to GitHub
2. Go to [https://vercel.com](https://vercel.com) and sign up with GitHub
3. Click **Add New** > **Project**
4. Import your GitHub repository
5. In the "Environment Variables" section, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
6. Click **Deploy**

Your site will be live at `your-project.vercel.app` and auto-deploys whenever you push to GitHub!
