import React, { useState } from "react";

type Size = "sm" | "md" | "lg";

const SIZE_MAP: Record<Size, number> = {
  sm: 16,
  md: 24,
  lg: 32,
};

interface StarRatingProps {
  value: number; // 0-5
  onChange?: (value: number) => void;
  readOnly?: boolean;
  size?: Size;
  ariaLabel?: string;
}

const StarIcon: React.FC<{ filled: boolean; size: number }> = ({ filled, size }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={filled ? "currentColor" : "none"}
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 .587l3.668 7.431 8.2 1.192-5.934 5.786 1.402 8.17L12 18.896l-7.336 3.87 1.402-8.17L.132 9.21l8.2-1.192L12 .587z" />
  </svg>
);

const StarRating: React.FC<StarRatingProps> = ({ value, onChange, readOnly = false, size = "md", ariaLabel }) => {
  const [hover, setHover] = useState<number | null>(null);
  const starSize = SIZE_MAP[size];

  const displayValue = hover ?? value;

  return (
    <div role="radiogroup" aria-label={ariaLabel || "Star rating"} style={{ display: "inline-flex", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = i <= displayValue;
        if (readOnly || !onChange) {
          return (
            <span key={i} aria-hidden="false" role="img" title={`${i} star`} style={{ color: filled ? "#f6b93b" : "#cbd5e1" }}>
              <StarIcon filled={filled} size={starSize} />
            </span>
          );
        }

        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={i === value}
            aria-label={`${i} stars`}
            onClick={() => onChange(i)}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            style={{
              background: "transparent",
              border: "none",
              padding: 0,
              cursor: "pointer",
              color: filled ? "#f6b93b" : "#cbd5e1",
            }}
          >
            <StarIcon filled={filled} size={starSize} />
          </button>
        );
      })}
    </div>
  );
};

export default StarRating;
