import ReviewForm from '@/components/forms/ReviewForm';

export const metadata = {
  title: 'Nueva Reseña',
};

export default function Page() {
  return (
    <main>
      <section style={{ padding: '2rem 0' }}>
        <div className="container">
          <ReviewForm />
        </div>
      </section>
    </main>
  );
}
