import { NotFoundBeacon } from "@/features/telemetry/Beacon";

export default function NotFound() {
  // Locale-neutral: the layout already supplies lang/dir and navigation.
  // The beacon tells the admin report which path is broken (ADR 0025).
  return (
    <section className="section">
      <div className="container">
        <NotFoundBeacon />
        <h1>404</h1>
        <p>
          <span lang="ar">الصفحة غير موجودة</span> · <span lang="en">Page not found</span>
        </p>
      </div>
    </section>
  );
}
