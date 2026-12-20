import { useRef } from 'react';

interface PhotoGalleryProps {
  photos: string[];
  index: number;
  onIndexChange: (index: number) => void;
  taskName: string;
}

const SWIPE_DISTANCE = 44;

/** 작업 사진 보기: 이전·다음 버튼 또는 좌우로 밀어서 넘긴다. */
export function PhotoGallery({ photos, index, onIndexChange, taskName }: PhotoGalleryProps) {
  const touchStart = useRef<{ x: number; y: number; id: number } | null>(null);
  if (!photos.length) return null;

  const current = Math.min(index, photos.length - 1);
  const show = (step: number) => onIndexChange((current + step + photos.length) % photos.length);
  const multiple = photos.length > 1;

  return (
    <div className="diary-photo-gallery">
      <div
        className="diary-photo-frame"
        onTouchStart={event => {
          const touch = event.touches.length === 1 ? event.touches[0] : null;
          touchStart.current = touch && { x: touch.clientX, y: touch.clientY, id: touch.identifier };
        }}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
        onTouchEnd={event => {
          const start = touchStart.current;
          touchStart.current = null;
          const end = event.changedTouches[0];
          if (!multiple || !start || !end || end.identifier !== start.id || event.touches.length) return;
          const dx = end.clientX - start.x;
          const dy = end.clientY - start.y;
          if (Math.abs(dx) < SWIPE_DISTANCE || Math.abs(dx) <= Math.abs(dy) * 1.5) return;
          show(dx < 0 ? 1 : -1);
        }}
      >
        <img src={photos[current]} alt={`${taskName} 작업 사진 ${current + 1}`} />
      </div>
      <div className="diary-photo-navigation">
        <button className="btn" type="button" aria-label="이전 사진" hidden={!multiple} onClick={() => show(-1)}>
          ‹
        </button>
        <p aria-live="polite">
          {current + 1} / {photos.length}
        </p>
        <button className="btn" type="button" aria-label="다음 사진" hidden={!multiple} onClick={() => show(1)}>
          ›
        </button>
      </div>
    </div>
  );
}
