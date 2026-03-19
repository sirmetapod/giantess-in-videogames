'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Game, Tag } from '@/types/database';

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<'games' | 'tags'>('games');

  // Games state
  const [games, setGames] = useState<Game[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [showGameForm, setShowGameForm] = useState(false);

  // Game form state
  const [gameTitle, setGameTitle] = useState('');
  const [gameDescription, setGameDescription] = useState('');
  const [gameCoverUrl, setGameCoverUrl] = useState('');
  const [gameYear, setGameYear] = useState('');
  const [gameSelectedTags, setGameSelectedTags] = useState<string[]>([]);
  const [gameImages, setGameImages] = useState<{ url: string; caption: string }[]>([]);
  const [gameVideos, setGameVideos] = useState<{ url: string; title: string }[]>([]);

  // Tag form state
  const [newTagName, setNewTagName] = useState('');

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      fetchGames();
      fetchTags();
    }
  }, [isLoggedIn]);

  async function checkAuth() {
    const { data: { session } } = await supabase.auth.getSession();
    setIsLoggedIn(!!session);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setLoginError(error.message);
    } else {
      setIsLoggedIn(true);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setIsLoggedIn(false);
  }

  async function fetchGames() {
    const { data } = await supabase.from('games').select('*').order('title');
    if (data) setGames(data);
  }

  async function fetchTags() {
    const { data } = await supabase.from('tags').select('*').order('name');
    if (data) setTags(data);
  }

  function resetGameForm() {
    setGameTitle('');
    setGameDescription('');
    setGameCoverUrl('');
    setGameYear('');
    setGameSelectedTags([]);
    setGameImages([]);
    setGameVideos([]);
    setEditingGame(null);
    setShowGameForm(false);
  }

  async function editGame(game: Game) {
    setEditingGame(game);
    setGameTitle(game.title);
    setGameDescription(game.description);
    setGameCoverUrl(game.cover_image_url);
    setGameYear(game.release_year?.toString() || '');

    // Fetch existing tags for this game
    const { data: gameTags } = await supabase
      .from('game_tags')
      .select('*')
      .eq('game_id', game.id);
    setGameSelectedTags((gameTags || []).map((gt: Record<string, string>) => gt.tag_id));

    // Fetch existing images
    const { data: images } = await supabase
      .from('game_images')
      .select('*')
      .eq('game_id', game.id)
      .order('sort_order');
    setGameImages((images || []).map((img: Record<string, string>) => ({ url: img.image_url, caption: img.caption || '' })));

    // Fetch existing videos
    const { data: videos } = await supabase
      .from('game_videos')
      .select('*')
      .eq('game_id', game.id)
      .order('sort_order');
    setGameVideos((videos || []).map((vid: Record<string, string>) => ({ url: vid.youtube_url, title: vid.title || '' })));

    setShowGameForm(true);
  }

  async function handleSaveGame(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      let gameId: string;

      if (editingGame) {
        // Update existing game
        const { error } = await supabase
          .from('games')
          .update({
            title: gameTitle,
            description: gameDescription,
            cover_image_url: gameCoverUrl,
            release_year: gameYear ? parseInt(gameYear) : null,
          })
          .eq('id', editingGame.id);

        if (error) throw error;
        gameId = editingGame.id;

        // Clear existing relations
        await supabase.from('game_tags').delete().eq('game_id', gameId);
        await supabase.from('game_images').delete().eq('game_id', gameId);
        await supabase.from('game_videos').delete().eq('game_id', gameId);
      } else {
        // Create new game
        const { data, error } = await supabase
          .from('games')
          .insert({
            title: gameTitle,
            description: gameDescription,
            cover_image_url: gameCoverUrl,
            release_year: gameYear ? parseInt(gameYear) : null,
          })
          .select()
          .single();

        if (error) throw error;
        gameId = data.id;
      }

      // Insert tags
      if (gameSelectedTags.length > 0) {
        await supabase.from('game_tags').insert(
          gameSelectedTags.map((tagId) => ({
            game_id: gameId,
            tag_id: tagId,
          }))
        );
      }

      // Insert images
      const validImages = gameImages.filter((img) => img.url.trim());
      if (validImages.length > 0) {
        await supabase.from('game_images').insert(
          validImages.map((img, index) => ({
            game_id: gameId,
            image_url: img.url,
            caption: img.caption || null,
            sort_order: index,
          }))
        );
      }

      // Insert videos
      const validVideos = gameVideos.filter((vid) => vid.url.trim());
      if (validVideos.length > 0) {
        await supabase.from('game_videos').insert(
          validVideos.map((vid, index) => ({
            game_id: gameId,
            youtube_url: vid.url,
            title: vid.title || null,
            sort_order: index,
          }))
        );
      }

      setMessage(editingGame ? 'Game updated!' : 'Game created!');
      resetGameForm();
      fetchGames();
    } catch (error) {
      setMessage(`Error: ${(error as Error).message}`);
    }
    setSaving(false);
  }

  async function handleDeleteGame(gameId: string) {
    if (!confirm('Are you sure you want to delete this game?')) return;

    await supabase.from('game_tags').delete().eq('game_id', gameId);
    await supabase.from('game_images').delete().eq('game_id', gameId);
    await supabase.from('game_videos').delete().eq('game_id', gameId);
    await supabase.from('ratings').delete().eq('game_id', gameId);
    await supabase.from('games').delete().eq('id', gameId);

    fetchGames();
    setMessage('Game deleted.');
  }

  async function handleAddTag(e: React.FormEvent) {
    e.preventDefault();
    if (!newTagName.trim()) return;

    const { error } = await supabase.from('tags').insert({ name: newTagName.trim() });
    if (error) {
      setMessage(`Error: ${error.message}`);
    } else {
      setNewTagName('');
      fetchTags();
      setMessage('Tag created!');
    }
  }

  async function handleDeleteTag(tagId: string) {
    if (!confirm('Delete this tag? It will be removed from all games.')) return;

    await supabase.from('game_tags').delete().eq('tag_id', tagId);
    await supabase.from('tags').delete().eq('id', tagId);
    fetchTags();
    setMessage('Tag deleted.');
  }

  // Login Screen
  if (!isLoggedIn) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 p-8">
            <h2 className="text-2xl font-bold text-center text-gray-900 dark:text-white mb-6">
              Admin Login
            </h2>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
              {loginError && (
                <p className="text-red-500 text-sm">{loginError}</p>
              )}
              <button
                type="submit"
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-xl transition-colors"
              >
                Log In
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Admin Dashboard
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
        <button
          onClick={handleLogout}
          className="text-sm text-gray-500 hover:text-red-500 transition-colors"
        >
          Log Out
        </button>
      </div>

      {/* Message */}
      {message && (
        <div className="mb-6 p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-xl text-purple-700 dark:text-purple-300 text-sm animate-in">
          {message}
          <button onClick={() => setMessage('')} className="float-right hover:opacity-70">×</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-800 rounded-xl p-1">
        <button
          onClick={() => setActiveTab('games')}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'games'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
              : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          Games ({games.length})
        </button>
        <button
          onClick={() => setActiveTab('tags')}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'tags'
              ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
              : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          Tags ({tags.length})
        </button>
      </div>

      {/* Games Tab */}
      {activeTab === 'games' && (
        <div>
          {!showGameForm ? (
            <>
              <button
                onClick={() => setShowGameForm(true)}
                className="mb-6 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-xl transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Add Game
              </button>

              <div className="space-y-3">
                {games.map((game) => (
                  <div
                    key={game.id}
                    className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-center gap-4">
                      {game.cover_image_url && (
                        <img
                          src={game.cover_image_url}
                          alt={game.title}
                          className="w-12 h-16 object-cover rounded-lg"
                        />
                      )}
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-white">{game.title}</h3>
                        <p className="text-sm text-gray-500">{game.release_year || 'No year'}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => editGame(game)}
                        className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteGame(game.id)}
                        className="px-3 py-1.5 text-sm bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40 text-red-600 dark:text-red-400 rounded-lg transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
                {games.length === 0 && (
                  <p className="text-center text-gray-400 py-10">No games yet. Add your first one!</p>
                )}
              </div>
            </>
          ) : (
            /* Game Form */
            <form onSubmit={handleSaveGame} className="space-y-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {editingGame ? 'Edit Game' : 'Add New Game'}
                </h2>
                <button
                  type="button"
                  onClick={resetGameForm}
                  className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  Cancel
                </button>
              </div>

              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    value={gameTitle}
                    onChange={(e) => setGameTitle(e.target.value)}
                    required
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="Game title"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Release Year
                  </label>
                  <input
                    type="number"
                    value={gameYear}
                    onChange={(e) => setGameYear(e.target.value)}
                    className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    placeholder="2024"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Cover Image URL *
                </label>
                <input
                  type="url"
                  value={gameCoverUrl}
                  onChange={(e) => setGameCoverUrl(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="https://example.com/cover.jpg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description *
                </label>
                <textarea
                  value={gameDescription}
                  onChange={(e) => setGameDescription(e.target.value)}
                  required
                  rows={4}
                  className="w-full px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y"
                  placeholder="Describe how giantesses appear in this game..."
                />
              </div>

              {/* Tags Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tags
                </label>
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() =>
                        setGameSelectedTags((prev) =>
                          prev.includes(tag.id)
                            ? prev.filter((id) => id !== tag.id)
                            : [...prev, tag.id]
                        )
                      }
                      className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                        gameSelectedTags.includes(tag.id)
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {tag.name}
                    </button>
                  ))}
                  {tags.length === 0 && (
                    <p className="text-sm text-gray-400">No tags yet. Create some in the Tags tab first.</p>
                  )}
                </div>
              </div>

              {/* Additional Images */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Additional Images
                  </label>
                  <button
                    type="button"
                    onClick={() => setGameImages([...gameImages, { url: '', caption: '' }])}
                    className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                  >
                    + Add Image
                  </button>
                </div>
                <div className="space-y-3">
                  {gameImages.map((img, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="url"
                        value={img.url}
                        onChange={(e) => {
                          const updated = [...gameImages];
                          updated[index].url = e.target.value;
                          setGameImages(updated);
                        }}
                        className="flex-1 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Image URL"
                      />
                      <input
                        type="text"
                        value={img.caption}
                        onChange={(e) => {
                          const updated = [...gameImages];
                          updated[index].caption = e.target.value;
                          setGameImages(updated);
                        }}
                        className="w-40 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Caption"
                      />
                      <button
                        type="button"
                        onClick={() => setGameImages(gameImages.filter((_, i) => i !== index))}
                        className="text-red-400 hover:text-red-600 px-2"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* YouTube Videos */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    YouTube Videos
                  </label>
                  <button
                    type="button"
                    onClick={() => setGameVideos([...gameVideos, { url: '', title: '' }])}
                    className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                  >
                    + Add Video
                  </button>
                </div>
                <div className="space-y-3">
                  {gameVideos.map((vid, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="url"
                        value={vid.url}
                        onChange={(e) => {
                          const updated = [...gameVideos];
                          updated[index].url = e.target.value;
                          setGameVideos(updated);
                        }}
                        className="flex-1 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="YouTube URL"
                      />
                      <input
                        type="text"
                        value={vid.title}
                        onChange={(e) => {
                          const updated = [...gameVideos];
                          updated[index].title = e.target.value;
                          setGameVideos(updated);
                        }}
                        className="w-40 px-3 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Video title"
                      />
                      <button
                        type="button"
                        onClick={() => setGameVideos(gameVideos.filter((_, i) => i !== index))}
                        className="text-red-400 hover:text-red-600 px-2"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-8 py-3 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white font-medium rounded-xl transition-colors"
                >
                  {saving ? 'Saving...' : editingGame ? 'Update Game' : 'Create Game'}
                </button>
                <button
                  type="button"
                  onClick={resetGameForm}
                  className="px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Tags Tab */}
      {activeTab === 'tags' && (
        <div>
          <form onSubmit={handleAddTag} className="flex gap-3 mb-6">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              className="flex-1 px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              placeholder="New tag name (e.g. Console, PC, RPG, 3D...)"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-xl transition-colors"
            >
              Add Tag
            </button>
          </form>

          <div className="flex flex-wrap gap-3">
            {tags.map((tag) => (
              <div
                key={tag.id}
                className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700"
              >
                <span className="text-gray-900 dark:text-white font-medium">{tag.name}</span>
                <button
                  onClick={() => handleDeleteTag(tag.id)}
                  className="text-red-400 hover:text-red-600 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
            {tags.length === 0 && (
              <p className="text-gray-400 py-10 w-full text-center">No tags yet. Create your first one above!</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
