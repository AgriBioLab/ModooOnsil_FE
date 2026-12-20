import defaultImage from '../../../assets/images/gh-default.svg';

/** 온실 사진. 사진이 없거나 열 수 없으면 기본 그림을 보여 준다. */
export function GreenhouseImage({ src, alt, className }: { src?: string | null; alt: string; className?: string }) {
  return (
    <img
      className={className}
      src={src || defaultImage}
      alt={alt}
      onError={event => {
        if (event.currentTarget.src !== defaultImage) event.currentTarget.src = defaultImage;
      }}
    />
  );
}
