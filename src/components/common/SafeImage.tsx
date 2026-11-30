import React, { useState, useEffect } from 'react';

export const SAFE_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt = 'Product image',
  className = '',
  fallbackSrc = SAFE_FALLBACK_IMAGE,
  ...props
}) => {
  const [imgSrc, setImgSrc] = useState<string>(() => {
    if (typeof src === 'string' && src.trim().length > 0) {
      return src;
    }
    return fallbackSrc;
  });
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (typeof src === 'string' && src.trim().length > 0) {
      setImgSrc(src);
      setHasError(false);
    } else {
      setImgSrc(fallbackSrc);
      setHasError(false);
    }
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (!hasError && imgSrc !== fallbackSrc) {
      setHasError(true);
      setImgSrc(fallbackSrc);
    }
  };

  return (
    <img
      src={imgSrc || fallbackSrc}
      alt={alt}
      className={className}
      onError={handleError}
      loading={props.loading || 'lazy'}
      {...props}
    />
  );
};
