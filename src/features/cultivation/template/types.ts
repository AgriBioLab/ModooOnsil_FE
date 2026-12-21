/** 템플릿 이름 최대 글자 수 */
export const TEMPLATE_NAME_LIMIT = 100;

/** 작업명 최대 글자 수 */
export const TEMPLATE_TASK_NAME_LIMIT = 100;

/** 작업 템플릿 (GET /api/task-templates, /api/task-templates/{templateId}) */
export interface TaskTemplateResponse {
  templateId: number;
  memberId: number;
  templateName: string;
  taskName: string | null;
  /** 관수, 방제, 환경 조절, 생육 관리, 기타 중 하나 (diary/types.ts의 TASK_TYPES) */
  taskType: string | null;
  taskContent: string | null;
}

/** 작업 템플릿 등록·수정 요청. 수정은 모든 항목을 덮어쓰므로 바꾸지 않는 값도 함께 보낸다. */
export interface TaskTemplateInput {
  /** 필수, 100자 이하 */
  templateName: string;
  /** 100자 이하 */
  taskName?: string | null;
  taskType?: string | null;
  /** 300자 이하 */
  taskContent?: string | null;
}
