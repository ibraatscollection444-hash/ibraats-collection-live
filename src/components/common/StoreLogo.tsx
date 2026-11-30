import React, { useState, useEffect } from 'react';
import { useStore } from '../../context/StoreContext';
import defaultLogoSvg from '../../assets/default-logo.svg';

export interface StoreLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  textClassName?: string;
  variant?: 'light' | 'dark';
  onClick?: () => void;
  priority?: boolean;
}

/**
 * Universal Store Logo Component
 * - Shows a sleek skeleton loading placeholder while settings are loading from Firestore
 * - Displays the persistent custom store logo from Firestore settings/main (logoUrl)
 * - Automatically falls back to the official "Ibraat's Collection" emblem asset if the image fails or is missing
 * - Keeps the store name proudly visible beside or below on mobile and desktop
 */
export const StoreLogo: React.FC<StoreLogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  textClassName = '',
  variant = 'light',
  onClick,
}) => {
  const { settings, settingsLoading } = useStore();
  const [imageError, setImageError] = useState(false);

  // Reset error state whenever the logo URL changes
  useEffect(() => {
    setImageError(false);
  }, [settings.logoUrl]);

  const heightClasses = {
    sm: 'h-7 sm:h-8',
    md: 'h-8 sm:h-9',
    lg: 'h-10 sm:h-12',
    xl: 'h-12 sm:h-14',
  };

  const maxWidthClasses = {
    sm: 'max-w-[100px] sm:max-w-[140px]',
    md: 'max-w-[120px] sm:max-w-[180px]',
    lg: 'max-w-[160px] sm:max-w-[220px]',
    xl: 'max-w-[200px] sm:max-w-[260px]',
  };

  const skeletonSizes = {
    sm: 'w-24 h-7',
    md: 'w-32 h-8 sm:h-9',
    lg: 'w-40 h-10 sm:h-12',
    xl: 'w-48 h-12 sm:h-14',
  };

  // Requirement 6: Loading placeholder while retrieving settings from Firestore
  if (settingsLoading) {
    return (
      <div className={`flex items-center gap-2.5 ${className}`}>
        <div className={`animate-pulse rounded-lg bg-stone-200/80 ${skeletonSizes[size]}`} />
      </div>
    );
  }

  // Determine whether to render the custom logo URL or the official default SVG emblem
  const activeLogoSrc = (settings.logoUrl && !imageError) ? settings.logoUrl : defaultLogoSvg;

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-2 sm:gap-2.5 select-none ${onClick ? 'cursor-pointer group' : ''} ${className}`}
    >
      <img
        src={activeLogoSrc}
        alt={settings.storeName || "Ibraat's Collection"}
        onError={() => {
          if (settings.logoUrl && !imageError) {
            console.warn('Store logo failed to load from URL, switching to official brand emblem:', settings.logoUrl);
            setImageError(true);
          }
        }}
        className={`${heightClasses[size]} w-auto ${maxWidthClasses[size]} object-contain shrink-0 transition-transform group-hover:scale-105`}
      />

      {showText && (
        <div className="flex flex-col min-w-0">
          <span
            className={`font-serif-luxury font-extrabold tracking-tight leading-tight truncate ${
              variant === 'dark' ? 'text-white' : 'text-[#111827] group-hover:text-black'
            } ${
              size === 'sm'
                ? 'text-xs sm:text-sm'
                : size === 'lg' || size === 'xl'
                ? 'text-lg sm:text-2xl'
                : 'text-sm sm:text-lg'
            } ${textClassName}`}
          >
            {settings.storeName || "Ibraat's Collection"}
          </span>
          <span
            className={`text-[7px] sm:text-[9px] uppercase tracking-[0.16em] sm:tracking-[0.2em] font-bold ${
              variant === 'dark' ? 'text-amber-400' : 'text-gray-400'
            } -mt-0.5 font-bengali truncate`}
          >
            BANGLADESH ONLINE STORE
          </span>
        </div>
      )}
    </div>
  );
};
