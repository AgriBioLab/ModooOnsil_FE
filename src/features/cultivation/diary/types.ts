/** 작업 상태 */
export type TaskStatus = '완료' | '미완료';

/** 작업 유형 선택지 */
export const TASK_TYPES = ['관수', '방제', '환경 조절', '생육 관리', '기타'];

/** 작업내용 최대 글자 수 */
export const TASK_CONTENT_LIMIT = 300;

/** AI 작성에 넣을 수 있는 최대 글자 수 */
export const AI_TEXT_LIMIT = 500;

/** 일지 하나에 붙일 수 있는 사진 수 */
export const DIARY_PHOTO_LIMIT = 10;

/** 재배일지 목록 한 줄 (GET /api/cultivation-diaries/page) */
export interface DiarySummary {
  diaryId: number;
  workedAt: string;
  planName: string;
  greenhouseName: string;
  cropName: string;
  varietyName: string;
  growthStage: string | null;
  taskCount: number;
  incompleteTaskCount: number;
}

/** 재배일지 상세 (GET /api/cultivation-diaries/{id}의 diary) */
export interface DiaryDetail {
  diaryId: number;
  planId: number;
  planName: string;
  greenhouseName: string;
  cropName: string;
  varietyName: string;
  workedAt: string;
  growthStage: string | null;
  /** 문자열 또는 {항목: 값} 형태 */
  stageChangeReason: string | Record<string, string> | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/** BE 작업 한 건 */
export interface DiaryTaskResponse {
  taskId: number;
  taskName: string;
  taskType: string;
  /** 'YYYY-MM-DDTHH:mm:ss' */
  taskTime: string;
  taskStatus: TaskStatus;
  taskContent: string | null;
}

/** 등록·수정 때 보내는 작업 (새 작업은 taskId가 null) */
export interface DiaryTaskInput {
  taskId: number | null;
  taskName: string;
  taskType: string;
  taskTime: string;
  taskStatus: string;
  taskContent: string;
}

/** AI가 만든 작업 초안. 저장된 작업이 아니다. */
export interface TaskDraft {
  taskName: string;
  taskType: string;
  /** 'HH:mm'. 글에 시각이 없으면 null */
  taskTime: string | null;
  /** 알 수 없으면 null */
  taskStatus: TaskStatus | null;
  taskContent: string;
  sourceText: string | null;
}

/** AI 작업 초안 응답 (POST /api/cultivation-diaries/task-drafts) */
export interface TaskDraftResponse {
  tasks: TaskDraft[];
  warnings: { code: string; sourceText: string | null; message: string }[];
}

/** BE 작업 사진 한 장 (GET /api/cultivation-diaries/{id}/images) */
export interface TaskImageResponse {
  taskImageId: number;
  taskId: number;
  /** img src에 그대로 쓰는 주소. 예: /files/diary/1/uuid.jpg */
  imageUrl: string;
  imageName: string | null;
  imageType: string | null;
  imageSize: number | null;
  createdAt: string | null;
}

/**
 * 화면에서 다루는 작업 사진.
 * - 서버에 저장된 사진: imageId가 있고 url은 서버 주소다.
 * - 새로 고른 사진: file이 있고 url은 브라우저 미리보기 주소(blob:)다. 일지를 저장할 때 서버로 올린다.
 */
export interface TaskPhoto {
  imageId?: number;
  url: string;
  file?: File;
}

/** 화면에서 다루는 작업 */
export interface Task {
  /** 서버 작업은 숫자 문자열, 새로 추가한 작업은 'NEW-...' */
  key: string;
  name: string;
  type: string;
  /** 'HH:mm'. 비어 있으면 미입력 */
  time: string;
  status: TaskStatus | '';
  content: string;
  photos: TaskPhoto[];
}

/** 일지를 쓸 수 있는 작기 (GET /api/cultivation-diaries/plans) */
export interface DiaryPlan {
  planId: number;
  planName: string;
  greenhouseName: string;
  cropName: string;
  varietyName: string;
  actualStartDate: string;
}

/** 작업일에 고를 수 있는 생육단계 (GET .../plans/{planId}/stages) */
export interface StageOptions {
  currentStage: string;
  /** 다음 단계로 넘어갈 수 있으면 그 단계 이름 */
  nextStage: string | null;
  /** 그 날짜에 이미 일지가 있으면 true */
  duplicate?: boolean;
}

export interface DiaryFilters {
  planName: string;
  greenhouseName: string;
  cropName: string;
  varietyName: string;
  workedDate: string;
}

/** 등록·수정 폼에서 입력하는 템플릿 값 */
export interface TemplateDraft {
  label: string;
  name: string;
  type: string;
  content: string;
}

/** 화면에서 다루는 작업 템플릿 */
export interface TaskTemplate extends TemplateDraft {
  id: number;
}
