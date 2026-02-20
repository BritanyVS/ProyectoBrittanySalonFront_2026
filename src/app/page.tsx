import ReviewsSection from '@/components/landing/ReviewsSection';

export default function Home() {
  return (
    <main>
      <header style={{ padding: '2rem 0', background: '#fff' }}>
        <div className="container">
          <h1>Brittany Salon</h1>
        </div>
      </header>

      <ReviewsSection limit={6} />

      <footer style={{ padding: '2rem 0', background: '#f8f9fa' }}>
        <div className="container text-center text-muted">© Brittany Salon</div>
      </footer>
    </main>
  );
}