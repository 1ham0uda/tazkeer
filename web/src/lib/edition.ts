/**
 * Build edition. "review" builds include religious content exported by
 * scripts/export_web_content.py and are served only behind a password.
 * The public build ("public", the default) never contains that content:
 * docs/decisions/0005 requires scholarly sign-off before religious text
 * goes public.
 */
export const isReviewEdition = process.env.TAZKEER_EDITION === "review";
