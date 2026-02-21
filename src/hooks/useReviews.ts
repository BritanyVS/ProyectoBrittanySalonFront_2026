import { useState, useEffect, useCallback } from 'react';
import { Review, ReviewsList, ReviewCreateDto, ReviewClientUpdateDto, ReviewResponseDto, ReviewUpdateDto } from '@/models/Review';
import reviewService from '@/services/reviewService';

export default function useReviews(initialClientId?: number) {
  const [reviews, setReviews] = useState<ReviewsList>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<any>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await reviewService.getAll();
      setReviews(res);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchByClient = useCallback(async (clientId?: number) => {
    if (!clientId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await reviewService.getByClient(clientId);
      setReviews(res);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialClientId) fetchByClient(initialClientId);
    else fetchAll();
  }, [initialClientId, fetchAll, fetchByClient]);

  const createReview = useCallback(async (dto: ReviewCreateDto) => {
    setLoading(true);
    setError(null);
    try {
      const created = await reviewService.create(dto);
      setReviews((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateClient = useCallback(async (reviewId: number, clientId: number, dto: ReviewClientUpdateDto) => {
    setLoading(true);
    setError(null);
    try {
      await reviewService.updateClient(reviewId, clientId, dto);
      await fetchAll();
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchAll]);

  const employeeUpdate = useCallback(async (reviewId: number, dto: ReviewUpdateDto) => {
    setLoading(true);
    setError(null);
    try {
      await reviewService.employeeUpdate(reviewId, dto);
      await fetchAll();
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchAll]);

  const addResponse = useCallback(async (reviewId: number, dto: ReviewResponseDto) => {
    setLoading(true);
    setError(null);
    try {
      const updated = await reviewService.addResponse(reviewId, dto);
      setReviews((prev) => prev.map(r => r.reviewId === updated.reviewId ? updated : r));
      return updated;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteResponse = useCallback(async (reviewId: number) => {
    setLoading(true);
    setError(null);
    try {
      await reviewService.deleteResponse(reviewId);
      await fetchAll();
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchAll]);

  const deleteReview = useCallback(async (reviewId: number, clientId: number) => {
    setLoading(true);
    setError(null);
    try {
      await reviewService.delete(reviewId, clientId);
      setReviews((prev) => prev.filter(r => r.reviewId !== reviewId));
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    reviews,
    loading,
    error,
    fetchAll,
    fetchByClient,
    createReview,
    updateClient,
    employeeUpdate,
    addResponse,
    deleteResponse,
    deleteReview,
  };
}
