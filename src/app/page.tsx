'use client';

import { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import GameCard from '@/components/GameCard';
import SearchAndFilter from '@/components/SearchAndFilter';
import type { GameWithDetails, Tag } from '@/types/database';

export default function HomePage() {
  const [games, setGames] = useState<GameWithDetails[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [sort, setSort] = useState('title_asc');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      // Fetch all games
      const { data: gamesData } = await supabase
        .from('games')
        .select('*')
        .order('title');

      // Fetch all tags
      const { data: tagsData } = await supabase
        .from('tags')
        .select('*')
        .order('name');

      // Fetch all game_tags
      const { data: gameTagsData } = await supabase
        .from('game_tags')
        .select('*');

      // Fetch all ratings
      const { data: ratingsData } = await supabase
        .from('ratings')
        .select('*');

      if (gamesData && tagsData) {
        const gamesWithDetails: GameWithDetails[] = gamesData.map((game) => {
          const gameTags = (gameTagsData || [])
            .filter((gt) => gt.game_id === game.id)
            .map((gt) => tagsData.find((t) => t.id === gt.tag_id))
            .filter(Boolean) as Tag[];

          const gameRatings = (ratingsData || []).filter((r) => r.game_id === game.id);
          const avgRating =
            gameRatings.length > 0
              ? gameRatings.reduce((sum, r) => sum + r.score, 0) / gameRatings.length
              : 0;

          return {
            ...game,
            tags: gameTags,
            average_rating: avgRating,
            rating_count: gameRatings.length,
            images: [],
            videos: [],
          };
        });

        setGames(gamesWithDetails);
        setTags(tagsData);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
    setLoading(false);
  }

  const handleTagToggle = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId)
        ? prev.filter((id) => id !== tagId)
        : [...prev, tagId]
    );
  };

  const filteredAndSortedGames = useMemo(() => {
    let filtered = games;

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (game) =>
          game.title.toLowerCase().includes(q) ||
          game.description.toLowerCase().includes(q)
      );
    }

    // Tag filter (AND logic - must match ALL selected tags)
    if (selectedTags.length > 0) {
      filtered = filtered.filter((game) =>
        selectedTags.every((tagId) =>
          game.tags.some((tag) => tag.id === tagId)
        )
      );
    }

    // Sort
    const sorted = [...filtered];
    switch (sort) {
      case 'title_asc':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'title_desc':
        sorted.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case 'rating_desc':
        sorted.sort((a, b) => b.average_rating - a.average_rating);
        break;
      case 'rating_asc':
        sorted.sort((a, b) => a.average_rating - b.average_rating);
        break;
      case 'newest':
        sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'oldest':
        sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        break;
      case 'year_desc':
        sorted.sort((a, b) => (b.release_year || 0) - (a.release_year || 0));
        break;
      case 'year_asc':
        sorted.sort((a, b) => (a.release_year || 0) - (b.release_year || 0));
        break;
    }

    return sorted;
  }, [games, searchQuery, selectedTags, sort]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Section */}
      <div className="text-center mb-10">
        <h1 className="text-4xl sm:text-5xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          Giantess in VideoGames
        </h1>
        <p className="mt-3 text-lg text-gray-600 dark:text-gray-400">
          The ultimate database of giantess appearances in video games
        </p>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-500">
          {games.length} games catalogued
        </p>
      </div>

      {/* Search and Filters */}
      <div className="mb-8">
        <SearchAndFilter
          tags={tags}
          selectedTags={selectedTags}
          onSearchChange={setSearchQuery}
          onTagToggle={handleTagToggle}
          onSortChange={setSort}
          searchQuery={searchQuery}
          sort={sort}
        />
      </div>

      {/* Results Count */}
      {(searchQuery || selectedTags.length > 0) && (
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          {filteredAndSortedGames.length} result{filteredAndSortedGames.length !== 1 ? 's' : ''} found
        </p>
      )}

      {/* Games Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="aspect-[3/4] bg-gray-200 dark:bg-gray-700 rounded-xl" />
              <div className="mt-3 h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
              <div className="mt-2 h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredAndSortedGames.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
          {filteredAndSortedGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20">
          <svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-500 dark:text-gray-400 text-lg">No games found</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-1">
            Try adjusting your search or filters
          </p>
        </div>
      )}
    </div>
  );
}
