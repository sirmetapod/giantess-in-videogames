'use client';

interface TagBadgeProps {
  name: string;
  selected?: boolean;
  onClick?: () => void;
  removable?: boolean;
  onRemove?: () => void;
}

export default function TagBadge({ name, selected, onClick, removable, onRemove }: TagBadgeProps) {
  return (
    <span
      onClick={onClick}
      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium transition-all
        ${onClick ? 'cursor-pointer' : ''}
        ${
          selected
            ? 'bg-purple-600 text-white shadow-md shadow-purple-200 dark:shadow-purple-900/30'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
        }
      `}
    >
      {name}
      {removable && onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-1 hover:text-red-400 transition-colors"
        >
          ×
        </button>
      )}
    </span>
  );
}
