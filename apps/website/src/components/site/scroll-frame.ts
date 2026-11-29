/**
 * One animation-frame loop for every scroll-driven effect on the page (ScrollProgress,
 * ProductTour). Each frame it reads the scroll position once, then lets every subscriber
 * write, in `order`. Separate loops would each read layout after another had written styles,
 * forcing the browser to recompute styles several times per frame (the hero lagged on phones
 * and slower laptops because of it).
 *
 * A subscriber returns true to be called again next frame (an eased value still settling);
 * otherwise it runs again on the next scroll or resize.
 */
type Run = (scrollY: number, viewport: number) => boolean | void;

const subscribers: { order: number; run: Run }[] = [];
let frame = 0;

function flush() {
  frame = 0;
  const scrollY = window.scrollY;
  const viewport = window.innerHeight;
  let again = false;
  for (const { run } of subscribers) if (run(scrollY, viewport)) again = true;
  if (again) requestScrollFrame();
}

export function requestScrollFrame() {
  if (!frame) frame = window.requestAnimationFrame(flush);
}

export function subscribeScrollFrame(order: number, run: Run): () => void {
  if (subscribers.length === 0) {
    window.addEventListener("scroll", requestScrollFrame, { passive: true });
    window.addEventListener("resize", requestScrollFrame);
  }
  const entry = { order, run };
  subscribers.push(entry);
  subscribers.sort((a, b) => a.order - b.order);
  requestScrollFrame();
  return () => {
    subscribers.splice(subscribers.indexOf(entry), 1);
    if (subscribers.length === 0) {
      window.removeEventListener("scroll", requestScrollFrame);
      window.removeEventListener("resize", requestScrollFrame);
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}
