import logoMark from '../../assets/images/logo-mark.svg';
import logoMarkWhite from '../../assets/images/logo-mark-white.svg';

/** 로고 심볼 + "모두의 온실" 글자. inverse는 어두운 배경(메뉴)용 */
export function BrandLockup({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className={`brand-lockup${inverse ? ' is-inverse' : ''}`}>
      <img className="brand-mark" src={inverse ? logoMarkWhite : logoMark} alt="" />
      <span className="brand-wordmark">모두의 온실</span>
    </span>
  );
}
