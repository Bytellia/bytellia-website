/**
 * Blog card preview: reuse the hand-built Signal Ink diagram already inside
 * each post, so cards show the real subject of the article and future posts
 * get a preview automatically. Posts without a diagram fall back to the
 * Bytellia introduction diagram.
 */
export function blogVisual(post: { id: string; body?: string }) {
  const match = (post.body ?? "").match(/!\[[^\]]*\]\((\/blog\/[^)\s]+\.svg)\)/);
  return match?.[1] ?? "/blog/hello-from-bytellia.svg";
}
