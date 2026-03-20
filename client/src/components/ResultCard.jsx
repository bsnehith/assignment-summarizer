function ResultCard({ title, children }) {
  return (
    <article className="result-card">
      <h2>{title}</h2>
      <div className="result-content">{children}</div>
    </article>
  );
}

export default ResultCard;
