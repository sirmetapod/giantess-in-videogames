'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import StarRating from '@/components/StarRating';
import TagBadge from '@/components/TagBadge';
import ImageGallery from '@/components/ImageGallery';
import YouTubeEmbed from '@/components/YouTubeEmbed';
import type { GameWithDetails } from '@/types/database';

export default function GameDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [game, setGame] = useState<GameWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRating, setUserRating] = useState<number | null>(null);
  const [ratingSubmitted, setRatingSubmitted] = useState(false);

  useEffect(() => {
    if (params.id) {
      fetchGame(params.id as string);
    }
  }, [params.id]);

  async function fetchGame(id: string) {
    setLoading(true);
    try {
      const { data: gameData } = await supabase
        .from('games')
        .select('*')
        .eq('id', id)
        .single();

      if (!gameData) {
        router.push('/');
        return;
      }

      const [
        { data: imagesData },
        { data: videosData },
        { data: tagsData },
        { data: ratingsData },
      ] = await Promise.all([
        supabase.from('game_images').select('*').eq('game_id', id).order('sort_order'),
        supabase.from('game_videos').select('*').eq('game_id', id).order('sort_order'),
        supabase
          .from('game_tags')
          .select('tag_id, tags(id, name, created_at)')
          .eq('game_id', id),
        supabase.from('ratings').select('*').eq('game_id', id),
      ]);

      const tags = (tagsData || [])
        .map((gt: Record<string, unknown>) => gt.tags as { id: string; name: string; created_at: string } | null)
        .filter(Boolean) as { id: string; name: string; created_at: string }[];

      const ratings = ratingsData || [];
      const avgRating =
        ratings.length > 0
          ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length
          : 0;

      setGame({
        ...gameData,
        tags,
        average_rating: avgRating,
        rating_count: ratings.length,
        images: imagesData || [],
        videos: videosData || [],
      });
    } catch (error) {
      console.error('Error fetching game:', error);
    }
    setLoading(false);
  }

  async function handleRate(score: number) {
    if (!game) return;

    setUserRating(score);
    setRatingSubmitted(true);

    try {
      await supabase.from('ratings').insert({
        game_id: game.id,
        score,
      });

      // Refresh game data to update average
      fetchGame(game.id);
    } catch (error) {
      console.error('Error submitting rating:', error);
    }

    setTimeout(() => setRatingSubmitted(false), 2000);
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
          <div className="aspect-video bg-gray-200 dark:bg-gray-700 rounded-xl" />
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full" />
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6" />
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-4/6" />
          </div>
        </div>
      </div>
    );
  }

  if (!game) return null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back Button */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors mb-6"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to list
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        {/* Left Column - Images */}
        <div className="lg:col-span-3">
          <ImageGallery
            images={game.images}
            coverImage={game.cover_image_url}
            gameTitle={game.title}
          />
        </div>

        {/* Right Column - Info */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {game.title}
            </h1>
            {game.release_year && (
              <p className="text-lg text-gray-500 dark:text-gray-400 mt-1">
                {game.release_year}
              </p>
            )}
          </div>

          {/* Rating Section */}
          <div className="bg-white dark:bg-gray-800 rounded-xl p-5 border border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
              Community Rating
            </h3>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl font-bold text-gray-900 dark:text-white">
                {game.average_rating.toFixed(1)}
              </span>
              <div>
                <StarRating rating={Math.round(game.average_rating)} size="md" />
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  {game.rating_count} vote{game.rating_count !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Rate this game:
              </h4>
              <StarRating
                rating={userRating || 0}
                interactive
                onRate={handleRate}
                size="lg"
              />
              {ratingSubmitted && (
                <p className="text-sm text-green-600 dark:text-green-400 mt-2 animate-in">
                  Thanks for voting!
                </p>
              )}
            </div>
          </div>

          {/* Tags */}
          {game.tags.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {game.tags.map((tag) => (
                  <TagBadge key={tag.id} name={tag.name} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
          About
        </h2>
        <div className="prose dark:prose-invert max-w-none">
          <p className="text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
            {game.description}
          </p>
        </div>
      </div>

      {/* Videos */}
      {game.videos.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            Videos
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {game.videos.map((video) => (
              <YouTubeEmbed
                key={video.id}
                url={video.youtube_url}
                title={video.title || undefined}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
