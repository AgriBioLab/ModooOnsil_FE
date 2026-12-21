import { useRef, useState } from 'react';
import { DIARY_PHOTO_LIMIT, type TaskPhoto } from '../types';
import { PhotoGallery } from './PhotoGallery';

interface Props {
  photos: TaskPhoto[];
  /** 일지 전체 사진 수 (한도 검사용) */
  totalPhotos: number;
  taskName: string;
  onChange: (photos: TaskPhoto[]) => void;
}

/**
 * 작업 사진 촬영·불러오기·삭제.
 * 고른 사진은 바로 올리지 않고 파일과 미리보기 주소(blob:)로 들고 있다가, 일지를 저장할 때 서버로 올린다.
 * 서버 사진을 지워도 저장하기 전까지는 서버에서 지우지 않는다.
 */
export function TaskPhotoEditor({ photos, totalPhotos, taskName, onChange }: Props) {
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const [index, setIndex] = useState(0);
  const [warning, setWarning] = useState('');

  function addFiles(fileList: FileList | null) {
    const files = [...(fileList ?? [])].filter(file => file.type.startsWith('image/'));
    setWarning('');
    // 남은 장수보다 많이 고르면 남은 장수만큼만 추가한다(MOD-38).
    const remaining = Math.max(0, DIARY_PHOTO_LIMIT - totalPhotos);
    const accepted = files.slice(0, remaining);
    if (accepted.length < files.length) {
      setWarning(`사진은 일지당 최대 ${DIARY_PHOTO_LIMIT}장까지 추가할 수 있습니다.`);
    }
    if (!accepted.length) return;
    setIndex(photos.length);
    onChange([...photos, ...accepted.map(file => ({ url: URL.createObjectURL(file), file }))]);
  }

  function removeCurrent() {
    setWarning('');
    const current = Math.min(index, photos.length - 1);
    const removed = photos[current];
    if (removed.file) URL.revokeObjectURL(removed.url);
    onChange(photos.filter((_, position) => position !== current));
    setIndex(Math.max(0, Math.min(current, photos.length - 2)));
  }

  return (
    <section className="field wide diary-photo-editor">
      <div className="diary-photo-heading">
        <strong>작업 사진</strong>
        <span className="diary-photo-count">{photos.length}장</span>
      </div>
      <div className="diary-photo-preview">
        <PhotoGallery photos={photos.map(photo => photo.url)} index={index} onIndexChange={setIndex} taskName={taskName || '새 작업'} />
      </div>
      <p className="diary-photo-warning" role="alert">
        {warning}
      </p>
      <div className="diary-photo-actions">
        <button className="btn" type="button" onClick={() => camera.current?.click()}>
          촬영하기
        </button>
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={event => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
        />
        <button className="btn" type="button" onClick={() => library.current?.click()}>
          불러오기
        </button>
        <input
          ref={library}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={event => {
            addFiles(event.target.files);
            event.target.value = '';
          }}
        />
        {photos.length > 0 && (
          <button className="btn diary-photo-remove" type="button" onClick={removeCurrent}>
            사진 삭제
          </button>
        )}
      </div>
    </section>
  );
}
