import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { WEEKDAYS, addMonths, monthGrid, monthOf, todayIso } from '../utils/date';

// 날짜 선택 달력. 값은 'YYYY-MM-DD' 문자열이고, 비어 있으면 ''.

function CalendarIcon() {
  return (
    <svg className="drp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

/** 바깥을 누르거나 Esc를 누르면 닫히는 달력 팝오버의 열림 상태 */
function usePopover() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      trigger.current?.focus({ preventScroll: true });
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return { open, setOpen, wrap, trigger };
}

interface MonthPaneProps {
  month: Date;
  onMonthChange: (month: Date) => void;
  title?: string;
  renderDay: (iso: string, day: number) => ReactNode;
  footer?: ReactNode;
}

/** 한 달 달력. 날짜 칸 모양은 renderDay가 정한다. */
function MonthPane({ month, onMonthChange, title, renderDay, footer }: MonthPaneProps) {
  return (
    <div className="drp-pane">
      {title && <div className="drp-pane-title">{title}</div>}
      <div className="drp-nav">
        <button type="button" className="drp-nav-btn" aria-label="이전 달" onClick={() => onMonthChange(addMonths(month, -1))}>
          ‹
        </button>
        <strong>
          {month.getFullYear()}년 {month.getMonth() + 1}월
        </strong>
        <button type="button" className="drp-nav-btn" aria-label="다음 달" onClick={() => onMonthChange(addMonths(month, 1))}>
          ›
        </button>
      </div>
      <div className="drp-weekdays">
        {WEEKDAYS.map(day => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="drp-days">
        {monthGrid(month).map(cell =>
          cell.inMonth ? (
            <Fragment key={cell.iso}>{renderDay(cell.iso, cell.day)}</Fragment>
          ) : (
            <span key={cell.iso} className="drp-day is-out">
              {cell.day}
            </span>
          ),
        )}
      </div>
      {footer}
    </div>
  );
}

interface SingleDatePickerProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  /** false면 "초기화" 버튼을 숨긴다 (필수 날짜) */
  clearable?: boolean;
  placeholder?: string;
}

/** 날짜 하나를 고르는 달력 */
export function SingleDatePicker({
  id,
  value,
  onChange,
  min = '',
  max = '',
  disabled,
  clearable = true,
  placeholder = '연도-월-일',
}: SingleDatePickerProps) {
  const { open, setOpen, wrap, trigger } = usePopover();
  const [month, setMonth] = useState(() => monthOf(value || todayIso()));
  const outOfRange = (iso: string) => Boolean((min && iso < min) || (max && iso > max));

  function toggle() {
    if (!open) setMonth(monthOf(value || todayIso()));
    setOpen(!open);
  }

  function pick(iso: string) {
    onChange(iso);
    setOpen(false);
  }

  return (
    <div className="drp-wrap drp-single-wrap" ref={wrap}>
      <button
        ref={trigger}
        type="button"
        id={`${id}Trigger`}
        className={`ctrl drp-trigger${value ? '' : ' is-placeholder'}`}
        aria-expanded={open}
        disabled={disabled}
        onClick={toggle}
      >
        <span>{value || placeholder}</span>
        <CalendarIcon />
      </button>
      {open && (
        <div className="drp-popover drp-single" role="dialog" aria-label="날짜 선택 달력">
          <MonthPane
            month={month}
            onMonthChange={setMonth}
            renderDay={(iso, day) => (
              <button
                type="button"
                className={`drp-day${iso === value ? ' is-selected' : ''}`}
                disabled={outOfRange(iso)}
                onClick={() => pick(iso)}
              >
                {day}
              </button>
            )}
          />
          <div className="drp-foot">
            {clearable ? (
              <button type="button" className="btn xs" onClick={() => pick('')}>
                초기화
              </button>
            ) : (
              <span />
            )}
            <div className="drp-foot-right">
              <button type="button" className="btn xs" disabled={outOfRange(todayIso())} onClick={() => pick(todayIso())}>
                오늘
              </button>
              <button type="button" className="btn xs" onClick={() => setOpen(false)}>
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export interface DateRange {
  from: string;
  to: string;
}

interface DateRangePickerProps {
  id: string;
  value: DateRange;
  onChange: (value: DateRange) => void;
}

const rangeLabel = ({ from, to }: DateRange) =>
  from || to ? `${from || '연도-월-일'} ~ ${to || '연도-월-일'}` : '연도-월-일 ~ 연도-월-일';

/** 시작일·종료일을 고르는 달력. "선택완료"를 눌러야 값이 바뀐다. */
export function DateRangePicker({ id, value, onChange }: DateRangePickerProps) {
  const { open, setOpen, wrap, trigger } = usePopover();
  const [draft, setDraft] = useState(value);
  const [fromMonth, setFromMonth] = useState(() => monthOf(todayIso()));
  const [toMonth, setToMonth] = useState(() => addMonths(monthOf(todayIso()), 1));

  function toggle() {
    if (!open) {
      setDraft(value);
      const start = monthOf(value.from || todayIso());
      setFromMonth(start);
      setToMonth(value.to ? monthOf(value.to) : addMonths(start, 1));
    }
    setOpen(!open);
  }

  /** 시작일이 종료일보다 늦어지지 않게 맞춘다. */
  function pickDate(side: 'from' | 'to', iso: string) {
    setDraft(current => {
      if (side === 'from') return { from: iso, to: current.to && iso > current.to ? iso : current.to };
      return { to: iso, from: current.from && iso < current.from ? iso : current.from };
    });
  }

  function pickToday(side: 'from' | 'to') {
    pickDate(side, todayIso());
    (side === 'from' ? setFromMonth : setToMonth)(monthOf(todayIso()));
  }

  function renderPane(side: 'from' | 'to') {
    return (
      <MonthPane
        title={side === 'from' ? '시작일' : '종료일'}
        month={side === 'from' ? fromMonth : toMonth}
        onMonthChange={side === 'from' ? setFromMonth : setToMonth}
        renderDay={(iso, day) => {
          const edge = iso === draft.from || iso === draft.to;
          const inRange = draft.from && draft.to && iso > draft.from && iso < draft.to;
          return (
            <button
              type="button"
              className={`drp-day${edge ? ' is-selected' : ''}${inRange ? ' is-in-range' : ''}`}
              onClick={() => pickDate(side, iso)}
            >
              {day}
            </button>
          );
        }}
        footer={
          <div className="drp-pane-foot">
            <button type="button" className="btn xs" onClick={() => pickToday(side)}>
              오늘
            </button>
          </div>
        }
      />
    );
  }

  const hasValue = Boolean(value.from || value.to);

  return (
    <div className="drp-wrap" ref={wrap}>
      <button
        ref={trigger}
        type="button"
        id={`${id}Trigger`}
        className={`ctrl drp-trigger${hasValue ? '' : ' is-placeholder'}`}
        aria-expanded={open}
        onClick={toggle}
      >
        <span>{rangeLabel(value)}</span>
        <CalendarIcon />
      </button>
      {open && (
        <div className="drp-popover" role="dialog" aria-label="기간 선택 달력">
          <div className="drp-grid">
            {renderPane('from')}
            {renderPane('to')}
          </div>
          <div className="drp-foot">
            <button
              type="button"
              className="btn xs"
              onClick={() => {
                onChange({ from: '', to: '' });
                setOpen(false);
              }}
            >
              초기화
            </button>
            <div className="drp-foot-right">
              <button type="button" className="btn xs" onClick={() => setOpen(false)}>
                닫기
              </button>
              <button
                type="button"
                className="btn main xs"
                onClick={() => {
                  onChange(draft);
                  setOpen(false);
                }}
              >
                선택완료
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
