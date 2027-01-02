import { type ImgHTMLAttributes, type ReactNode, useCallback, useState } from 'react';

export function useImageAvailability(src: string | null | undefined): {
  isAvailable: boolean;
  handleError: () => void;
} {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const handleError = useCallback(() => {
    if (src) {
      setFailedSrc(src);
    }
  }, [src]);

  return {
    isAvailable: Boolean(src) && failedSrc !== src,
    handleError,
  };
}

interface SafeImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string | null | undefined;
  fallback?: ReactNode;
}

export function SafeImage({
  src,
  fallback = null,
  decoding = 'async',
  onError,
  ...rest
}: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return <>{fallback}</>;
  }

  return (
    <img
      {...rest}
      src={src}
      decoding={decoding}
      onError={(e) => {
        setFailedSrc(src);
        onError?.(e);
      }}
    />
  );
}
