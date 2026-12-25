import * as React from 'react';
import classNames from 'classnames';
import { AnimatePresence, motion } from 'motion/react';
import type { UserAvatarItem, UserAvatarsProps } from './user-avatars.types';
import styles from './user-avatars.module.css';

function initialsOf(name: string | undefined): string {
  if (!name) return '?';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function UserAvatars({
  users,
  size = 56,
  className,
  maxVisible = 7,
  isRightToLeft = false,
  isOverlapOnly = false,
  overlap = 60,
  focusScale = 1.2,
  tooltipPlacement = 'bottom',
  onUserClick,
}: UserAvatarsProps) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  const slicedUsers = users.slice(0, Math.min(maxVisible + 1, users.length + 1));
  const exceedMaxLength = users.length > maxVisible;

  const handleKeyEnter = (e: React.KeyboardEvent<HTMLDivElement>, index: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setHoveredIndex(index);
      if (onUserClick) onUserClick(slicedUsers[index]);
    }
  };

  return (
    <div className={classNames('relative flex items-center', className)}>
      {slicedUsers.map((user, index) => {
        const isHoveredOne = hoveredIndex === index;
        const isLengthBubble = exceedMaxLength && maxVisible === index;

        const diff = 1 - overlap / 100;
        const zIndex =
          isHoveredOne && isOverlapOnly ? slicedUsers.length : isRightToLeft ? slicedUsers.length - index : index;

        const shouldScale = isHoveredOne && (!exceedMaxLength || slicedUsers.length - 1 !== index);

        const shouldShift =
          hoveredIndex !== null &&
          (isRightToLeft ? index < hoveredIndex : index > hoveredIndex) &&
          !isOverlapOnly;

        const baseGap = Number(size) * (overlap / 100);
        const neededGap = (Number(size) * (1 + focusScale)) / 2;
        const shift = Math.max(0, neededGap - baseGap);

        return (
          <motion.div
            key={user.id}
            role={onUserClick ? 'button' : 'img'}
            aria-label={user.name || 'User avatar'}
            className={classNames(
              'relative cursor-pointer rounded-full outline-none',
              'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            )}
            style={{
              width: size,
              height: size,
              zIndex,
              marginLeft: index === 0 ? 0 : -Number(size) * diff,
            }}
            tabIndex={0}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            onFocus={() => setHoveredIndex(index)}
            onBlur={() => setHoveredIndex(null)}
            onKeyDown={(e) => handleKeyEnter(e, index)}
            onClick={onUserClick ? () => onUserClick(user) : undefined}
            animate={{
              scale: shouldScale ? focusScale : 1,
              x: shouldShift ? shift * (isRightToLeft ? -1 : 1) : 0,
            }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          >
            <div
              className={classNames(
                'h-full w-full overflow-hidden rounded-full',
                styles.avatar,
                user.alert && (user.alertTone === 'info' ? styles.alertRingInfo : styles.alertRing),
              )}
            >
              {isLengthBubble ? (
                <div className={styles.countBubble}>+{users.length - maxVisible}</div>
              ) : user.image ? (
                <img src={user.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className={styles.initials}>{initialsOf(user.name)}</div>
              )}
            </div>

            <AnimatePresence>
              {shouldScale && user.name && (
                <motion.div
                  role="tooltip"
                  initial={{ opacity: 0, y: tooltipPlacement === 'bottom' ? 8 : -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: tooltipPlacement === 'bottom' ? 8 : -8 }}
                  transition={{ duration: 0.18 }}
                  className={classNames(
                    'absolute left-1/2 z-50',
                    tooltipPlacement === 'bottom' ? 'top-full mt-2' : 'bottom-full mb-2',
                  )}
                >
                  <div
                    className={classNames(
                      styles.tooltip,
                      'whitespace-nowrap px-2 py-1 text-xs',
                      '-translate-x-1/2',
                    )}
                  >
                    {user.name}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}
