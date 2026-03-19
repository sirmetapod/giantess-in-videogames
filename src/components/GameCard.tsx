'use client';

import Link from 'next/link';
import Image from 'next/image';
import StarRating from './StarRating';
import TagBadge from './TagBadge';
import type { GameWithDetails } from '@/types/database';

interface GameCardProps {
  game: GameWithDetails;
}

export default function GameCard({ game }: GameCardProps) {
  return (
    <Link href={`/game/${game.id}`} className="group">
      <div className="bg-white dark:bg-gray-800 rounded-xl overflow-hidden shadow-sm hover:shadow-lg dark:shadow-gray-900/30 transition-all duration-300 hover:-translate-y-1 border border-gray-200 dark:border-gray-700">
        {/* Cover Image */}
        <div className="relative aspect-[3/4] overflow-hidden bg-gray-100 dark:bg-gray-700">
          {game.cover_image_url ? (
            <Image
              src={game.cover_image_url}
              alt={game.title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-gray-400 dark:text-gray-500">
              <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </div>

        {/* Card Content */}
        <div className="p-4">
          <h3 className="font-semibold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors line-clamp-2">
            {game.title}
          </h3>

          {game.release_year && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {game.release_year}
            </p>
          )}

          <div className="mt-2">
            <StarRating
              rating={Math.round(game.average_rating)}
              totalRatings={game.rating_count}
              size="sm"
            />
          </div>

          {game.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {game.tags.slice(0, 3).map((tag) => (
                <TagBadge key={tag.id} name={tag.name} />
              ))}
              {game.tags.length > 3 && (
                <span className="text-xs text-gray-400 dark:text-gray-500 self-center">
                  +{game.tags.length - 3}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
