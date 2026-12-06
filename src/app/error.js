'use client';
export default function Error({ reset }) {
  return (
    <div className="splash"><div style={{ maxWidth: 340, padding: 24 }}>
      <img src="/logo.png" alt="" style={{ animation: 'none' }} />
      <h2 style={{ margin: '0 0 8px' }}>Something went wrong</h2>
      <p style={{ color: '#C9D0F5', margin: '0 0 20px' }}>The page could not load. Check your internet and try again.</p>
      <button className="btn" style={{ background: '#fff' }} onClick={() => reset()}>Try again</button>
    </div></div>
  );
}
