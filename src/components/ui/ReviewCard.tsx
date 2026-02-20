import React from 'react';
import { Review } from '@/models/Review';
import StarRating from './StarRating';

interface Props {
  review: Review;
}

export default function ReviewCard({ review }: Props) {
  const name = review.clientName || `Cliente ${review.clientId}`;
  const date = new Date(review.reviewDate).toLocaleDateString();
  const initials = name.split(' ').map(s => s[0]).slice(0,2).join('').toUpperCase();

  return (
    <div className="card h-100 shadow-sm">
      <div className="card-body d-flex flex-column">
        <div className="d-flex align-items-center mb-2">
          <div style={{ width:48, height:48, borderRadius:24, background:'#f1f5f9', display:'flex', alignItems:'center', justifyContent:'center', marginRight:12 }}>
            <strong>{initials}</strong>
          </div>
          <div>
            <div className="fw-bold">{name}</div>
            <div className="text-muted small">{date}</div>
          </div>
        </div>

        <div className="mb-2">
          <StarRating value={review.rating} readOnly size="sm" />
        </div>

        <div className="mb-3" style={{ flex: 1 }}>
          <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{review.comment}</p>
        </div>

        {review.imageUrl && (
          <div className="mt-2">
            <img src={review.imageUrl} alt="review" style={{ maxWidth: '100%', maxHeight: 160, objectFit: 'cover' }} />
          </div>
        )}

        {review.response && (
          <div className="mt-3 p-2 bg-light rounded small">
            <strong>Respuesta:</strong>
            <div>{review.response}</div>
          </div>
        )}
      </div>
    </div>
  );
}
