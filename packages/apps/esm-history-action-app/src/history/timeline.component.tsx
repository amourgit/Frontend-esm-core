import { motion } from 'framer-motion';
import { CalendarRange } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// =============================================================================
//  TIMELINE — fil d'étapes (une entrée par jour)
//
//  Même composant que celui de la page « Événements de présence » (RH) :
//  titre de jour sticky à gauche, ligne de progression liée au scroll,
//  contenu à droite. Chaque entrée = { title, content, aside?, titleHref? }.
// =============================================================================

interface TimelineEntry {
  title: string;
  content: React.ReactNode;
  /** Bloc compact affiché sous le titre dans la colonne sticky (desktop). */
  aside?: React.ReactNode;
  /**
   * Lien de l'étape : sur desktop il remplace le nœud circulaire de la ligne
   * (icône calendrier, même empreinte `h-10 w-10`) ; sur mobile il s'affiche
   * à gauche du titre. Route interne.
   */
  titleHref?: string;
  /** Libellé accessible du lien de titre (défaut : le titre lui-même). */
  titleLinkLabel?: string;
}

export const Timeline = ({
  data,
  scrollContainer,
}: {
  data: TimelineEntry[];
  /**
   * Conteneur scrollable de la timeline. Absent ou non scrollable → la
   * progression suit le scroll de la fenêtre.
   */
  scrollContainer?: React.RefObject<HTMLDivElement | null>;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [progress, setProgress] = useState(0);

  // Hauteur de la ligne de progression = hauteur réelle du fil (ResizeObserver
  // pour suivre le reflow au filtrage).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setHeight(el.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [data.length]);

  // Progression 0→1 : le début du fil apparaît à 10 % du viewport visible et
  // se termine quand sa fin atteint 50 %. Le « viewport visible » est le
  // conteneur s'il scrolle, sinon la fenêtre.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const target = ref.current;
      if (!target) return;
      const scroller = scrollContainer?.current ?? null;
      const isScroller = !!scroller && scroller.scrollHeight > scroller.clientHeight + 4;
      const viewTop = isScroller ? scroller.getBoundingClientRect().top : 0;
      const viewHeight = isScroller ? scroller.clientHeight : window.innerHeight;
      const rect = target.getBoundingClientRect();
      const start = viewTop + viewHeight * 0.1;
      const end = viewTop + viewHeight * 0.5;
      const denominator = rect.height - (end - start);
      const value = denominator > 0 ? (start - rect.top) / denominator : 0;
      setProgress(Math.min(1, Math.max(0, value)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    const scroller = scrollContainer?.current ?? null;
    scroller?.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      scroller?.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [scrollContainer, data.length, height]);

  const renderTitle = (item: TimelineEntry, className: string) => (
    <h3 className={className}>
      {item.titleHref ? (
        <span className="flex items-center gap-3 md:gap-4">
          <Link
            to={item.titleHref}
            aria-label={item.titleLinkLabel ?? item.title}
            title={item.titleLinkLabel ?? item.title}
            className="inline-flex shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <CalendarRange className="h-5 w-5" />
          </Link>
          <span>{item.title}</span>
        </span>
      ) : (
        item.title
      )}
    </h3>
  );

  return (
    <div className="font-sans w-full md:px-10">
      <div className="relative w-full pb-20" ref={ref}>
        {data.map((item, index) => (
          <div key={index} className="flex justify-start pt-10 md:pt-40 md:gap-10">
            <div className="sticky flex flex-col z-40 items-center top-40 self-start max-w-xs lg:max-w-sm md:w-full">
              {item.titleHref ? (
                <Link
                  to={item.titleHref}
                  aria-label={item.titleLinkLabel ?? item.title}
                  title={item.titleLinkLabel ?? item.title}
                  className="absolute left-3 top-0 flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                >
                  <CalendarRange className="h-5 w-5" />
                </Link>
              ) : (
                <div className="h-10 absolute left-3 md:left-3 w-10 rounded-full bg-card border border-border flex items-center justify-center">
                  <div className="h-4 w-4 rounded-full bg-muted border border-border" />
                </div>
              )}
              <h3 className="hidden md:block text-xl md:pl-20 md:text-5xl font-bold text-muted-foreground">
                {item.title}
              </h3>
              {item.aside ? <div className="hidden w-full md:block md:pl-20">{item.aside}</div> : null}
            </div>

            <div className="relative pl-20 pr-4 md:pl-4 w-full">
              {renderTitle(item, 'md:hidden block text-2xl mb-4 text-left font-bold text-muted-foreground')}
              {item.aside ? <div className="md:hidden mb-4">{item.aside}</div> : null}
              {item.content}{' '}
            </div>
          </div>
        ))}
        <div
          style={{
            height: height + 'px',
          }}
          className="absolute md:left-8 left-8 top-0 overflow-hidden w-[2px] bg-[linear-gradient(to_bottom,var(--tw-gradient-stops))] from-transparent from-[0%] via-border to-transparent to-[99%] [mask-image:linear-gradient(to_bottom,transparent_0%,black_10%,black_90%,transparent_100%)]"
        >
          <motion.div
            style={{
              height: progress * height,
              opacity: Math.min(1, progress / 0.1),
            }}
            className="absolute inset-x-0 top-0 w-[2px] bg-gradient-to-t from-primary via-primary/60 to-transparent from-[0%] via-[10%] rounded-full"
          />
        </div>
      </div>
    </div>
  );
};
