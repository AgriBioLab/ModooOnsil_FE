type FooterVariant = 'landing' | 'signup' | 'app';

const footerClass: Record<FooterVariant, string> = {
  landing: 'landing-footer',
  signup: 'signup-footer',
  app: 'site-footer',
};

export function SiteFooter({ variant }: { variant: FooterVariant }) {
  const brand = '모두의온실';
  const tagline = <span>농민이 언제 어디서나 쓰는 온실 재배관리</span>;
  const content = variant === 'landing' ? (
    <div className="landing-footer-inner">
      <span className="landing-footer-brand">{brand}</span>
      {tagline}
    </div>
  ) : (
    <>
      <strong>{brand}</strong>
      {tagline}
    </>
  );

  return <footer className={footerClass[variant]}>{content}</footer>;
}
