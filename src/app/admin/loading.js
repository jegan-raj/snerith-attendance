export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skel" style={{ height: 44, width: 280, marginBottom: 22 }} />
      <div className="kpis">{[0, 1, 2, 3].map(i => <div key={i} className="skel" style={{ height: 92, borderRadius: 20 }} />)}</div>
      <div className="skel" style={{ height: 300, borderRadius: 20 }} />
    </div>
  );
}
