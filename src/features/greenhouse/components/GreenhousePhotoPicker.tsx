import { useEffect, useRef, useState } from 'react';

interface Props {
  /** 이미 저장된 사진 주소 */
  savedUrl: string;
  /** 새로 고른 사진이 있으면 그 미리보기 주소, 없으면 '' */
  onPendingChange: (previewUrl: string) => void;
  onError: (message: string) => void;
}

/**
 * 온실 사진 고르기. 사진 업로드 API가 아직 없어서 고른 사진은 미리보기만 한다.
 * (미리보기 중에는 저장하지 못하게 GreenhouseFormPage가 막는다.)
 */
export function GreenhousePhotoPicker({ savedUrl, onPendingChange, onError }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ url: string; name: string }>();

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.type && !file.type.startsWith('image/')) {
      onError('이미지 파일을 선택해 주세요.');
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      URL.revokeObjectURL(url);
      onError('이 사진을 열 수 없습니다.');
      return;
    }
    setPreview({ url, name: file.name });
    onPendingChange(url);
    onError('');
  }

  function cancel() {
    setPreview(undefined);
    onPendingChange('');
    onError('');
  }

  const shown = preview?.url || savedUrl;

  return (
    <div className="field wide">
      <label htmlFor="ghPhotoFile">온실 사진</label>
      <input
        ref={fileInput}
        id="ghPhotoFile"
        type="file"
        accept="image/*"
        hidden
        onChange={event => {
          handleFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <div className="gh-photo-actions">
        <button className="btn" type="button" onClick={() => fileInput.current?.click()}>
          불러오기
        </button>
        {preview && (
          <button className="btn" type="button" onClick={cancel}>
            선택 취소
          </button>
        )}
      </div>
      {preview && (
        <p className="muted small" role="status">
          {preview.name} · 미리보기
        </p>
      )}
      {shown && (
        <div className="gh-photo-box gh-photo-preview">
          <img className="gh-detail-photo" src={shown} alt="온실 사진 미리보기" />
        </div>
      )}
    </div>
  );
}
