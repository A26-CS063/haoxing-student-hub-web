import React, { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

import { cn } from '@/lib/utils';

export interface TimelineEntry {
  title: string;
  subtitle?: string;
  content: React.ReactNode;
}

interface TimelineProps {
  data: TimelineEntry[];
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
  tone?: 'theme' | 'dark';
}

export const Timeline = ({ data, scrollContainerRef, tone = 'theme' }: TimelineProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const updateHeight = () => {
      setHeight(element.getBoundingClientRect().height);
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [data.length]);

  const { scrollYProgress } = useScroll({
    container: scrollContainerRef,
    target: containerRef,
    offset: ['start 15%', 'end 60%'],
  });

  const heightTransform = useTransform(scrollYProgress, [0, 1], [0, height]);
  const opacityTransform = useTransform(scrollYProgress, [0, 0.1], [0, 1]);

  const isDark = tone === 'dark';

  return (
    <div className={cn('w-full font-sans', isDark ? 'bg-transparent' : 'bg-background')} ref={containerRef}>
      <div ref={ref} className="relative mx-auto px-6 pb-16 md:px-10 md:pb-20">
        {data.map((item, index) => (
          <div key={`${item.title}-${index}`} className="flex justify-start pt-10 md:gap-10 md:pt-16">
            <div className="sticky top-8 z-30 flex max-w-xs flex-col items-start self-start md:w-full md:flex-row lg:max-w-sm">
              <div
                className={cn(
                  'absolute left-0 flex size-10 items-center justify-center rounded-full border',
                  isDark ? 'border-white/15 bg-zinc-950' : 'bg-background',
                )}
              >
                <div className="bg-primary size-3 rounded-full" />
              </div>
              <div className="hidden md:block md:pl-16">
                <h3
                  className={cn(
                    'font-heading text-2xl font-medium tracking-tight lg:text-3xl',
                    isDark ? 'text-white' : 'text-foreground',
                  )}
                >
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className={cn('mt-1.5 text-sm', isDark ? 'text-white/65' : 'text-muted-foreground')}>
                    {item.subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="relative w-full pr-0 pl-14 md:pl-4">
              <div className="mb-4 block md:hidden">
                <h3
                  className={cn(
                    'font-heading text-xl font-medium tracking-tight',
                    isDark ? 'text-white' : 'text-foreground',
                  )}
                >
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className={cn('mt-1 text-xs', isDark ? 'text-white/65' : 'text-muted-foreground')}>
                    {item.subtitle}
                  </p>
                )}
              </div>
              {item.content}
            </div>
          </div>
        ))}

        <div
          style={{ height: `${height}px` }}
          className={cn(
            'absolute top-0 left-[43px] w-[2px] overflow-hidden bg-gradient-to-b from-transparent to-transparent [mask-image:linear-gradient(to_bottom,transparent_0%,black_10%,black_90%,transparent_100%)] md:left-[59px]',
            isDark ? 'via-white/15' : 'via-border',
          )}
        >
          <motion.div
            style={{
              height: heightTransform,
              opacity: opacityTransform,
            }}
            className="from-primary via-primary/60 absolute inset-x-0 top-0 w-[2px] rounded-full bg-gradient-to-t from-[0%] via-[15%] to-transparent"
          />
        </div>
      </div>
    </div>
  );
};
