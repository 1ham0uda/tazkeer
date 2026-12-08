export default function NotFound() {
  // Locale-neutral: the layout already supplies lang/dir and navigation.
  return (
    <section className="section">
      <div className="container">
        <h1>404</h1>
        <p>
          <span lang="ar">الصفحة غير موجودة</span> · <span lang="en">Page not found</span>
        </p>
      </div>
    </section>
  );
}
