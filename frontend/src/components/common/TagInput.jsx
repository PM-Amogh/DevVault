import { useState } from 'react';
import { X } from 'lucide-react';

const TagInput = ({ tags = [], onChange, placeholder = 'Add tag and press Enter...' }) => {
  const [input, setInput] = useState('');

  const addTag = (raw) => {
    const clean = raw.trim();
    if (clean && !tags.includes(clean)) {
      onChange([...tags, clean]);
    }
    setInput('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(input);
    } else if (e.key === 'Backspace' && !input && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  };

  return (
    <div
      className="input"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 6,
        alignItems: 'center',
        minHeight: 40,
        padding: '6px 10px',
      }}
    >
      {tags.map((tag) => (
        <span key={tag} className="badge badge-purple">
          #{tag}
          <button
            type="button"
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            aria-label={`Remove ${tag}`}
            style={{ display: 'inline-flex', marginLeft: 2 }}
          >
            <X size={11} />
          </button>
        </span>
      ))}
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => input.trim() && addTag(input)}
        placeholder={tags.length === 0 ? placeholder : ''}
        style={{
          border: 'none',
          background: 'transparent',
          outline: 'none',
          flex: 1,
          minWidth: 120,
        }}
      />
    </div>
  );
};

export default TagInput;
