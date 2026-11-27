import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import CareerQuiz from './CareerQuiz';
import { saveProffTestResult } from './proffTestApi';
import UniversityDirectory from './UniversityDirectory';
import CasesPage, { CasesPreview } from './CasesPage';
import { casesLabels } from './casesData';
import { content, countries, riasec, TYPE_ORDER, typePalette } from './content';

const CareerScene = lazy(() => import('./CareerScene'));
const TestGate = lazy(() => import('./TestGate'));

const BASE_URL = import.meta.env.BASE_URL || '/';
const WHATSAPP = '996709694959';
const LANGUAGE_KEY = 'consulteam-language';

function asset(path) {
  if (!path || path.startsWith('http')) return path || '';
  return `${BASE_URL}${path.startsWith('/') ? path.slice(1) : path}`;
}

function Arrow({ back = false }) {
  return <span aria-hidden="true" className={back ? 'arrow arrow--back' : 'arrow'}>→</span>;
}

function CloseIcon() {
  return <span aria-hidden="true" className="close-glyph">×</span>;
}

function Brand({ inverse = false }) {
  return (
    <a className={`brand${inverse ? ' brand--inverse' : ''}`} href="/" aria-label="Consulteam — home">
      <span className="brand-mark" aria-hidden="true"><img src={asset('/consult-team-mark.png')} alt="" /></span>
      <span>Consulteam</span>
    </a>
  );
}

function DeveloperMark({ compact = false }) {
  return (
    <a className={`developer-watermark${compact ? ' developer-watermark--compact' : ''}`} href="https://ariet.site/" target="_blank" rel="noopener noreferrer" aria-label="Developed by Ariet — открыть портфолио">
      <span>{compact ? 'Ariet' : 'developed by Ariet'}</span>
      <svg viewBox="0 0 30 30" aria-hidden="true" focusable="false">
        <path d="M15 3v24M3 15h24M6.5 6.5l17 17M6.5 23.5l17-17" />
      </svg>
    </a>
  );
}

function Reveal({ children, className = '', ...props }) {
  return <div className={className} {...props}>{children}</div>;
}

function LanguageSwitcher({ lang, onChange }) {
  return (
    <div className="language-switcher" role="group" aria-label="Language">
      {['ky', 'ru', 'en'].map((code) => (
        <button key={code} type="button" className={lang === code ? 'is-active' : ''} aria-pressed={lang === code} onClick={() => onChange(code)}>
          {code}
        </button>
      ))}
    </div>
  );
}

function Header({ lang, setLang, copy }) {
  const [open, setOpen] = useState(false);
  const links = [
    ['/test', copy.nav.quiz],
    ['/how-it-works', copy.nav.approach],
    ['/types', lang === 'ky' ? 'Типтер' : lang === 'ru' ? 'Типы' : 'Types'],
    ['/countries', copy.nav.destinations],
    ['/universities', lang === 'ky' ? 'Университеттер' : lang === 'ru' ? 'Университеты' : 'Universities'],
    ['/cases', casesLabels[lang].nav],
    ['/exams', copy.nav.exams],
  ];

  return (
    <header className="site-header">
      <Brand />
      <nav className="desktop-nav" aria-label="Main navigation">
        {links.map(([href, label]) => <a key={href} href={href} aria-current={window.location.pathname === href ? 'page' : undefined}>{label}</a>)}
      </nav>
      <div className="header-actions">
        <LanguageSwitcher lang={lang} onChange={setLang} />
        <a className="header-cta" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">{copy.nav.contact}</a>
        <DeveloperMark compact />
        <button type="button" className={`menu-button${open ? ' is-open' : ''}`} onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label="Menu">
          <span /><span />
        </button>
      </div>
      <AnimatePresence>
        {open ? (
          <motion.nav className="mobile-nav" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} aria-label="Mobile navigation">
            {links.map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
            <LanguageSwitcher lang={lang} onChange={(code) => { setLang(code); setOpen(false); }} />
          </motion.nav>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function GlobeFallback() {
  return <svg className="globe-fallback" viewBox="0 0 600 600" role="img" aria-label="Глобус и самолёт на орбите">
    <circle cx="300" cy="300" r="185" fill="#16356e" stroke="#96d9ef" strokeWidth="3" />
    <path d="M208 156l65 5 18 27-14 25 35 31-17 39-48 3-29-39-38-8-12-37zm146 9 54 20 41 34-9 42-46 13-28-37-42 7-23-39zm-104 170 65-19 46 29-2 57-28 47-39 19-35-42-12-52zm169 17 28 12 21 37-38 21-38-20z" fill="#b9e6a8" />
    <ellipse cx="300" cy="300" rx="260" ry="126" transform="rotate(-23 300 300)" fill="none" stroke="#d8f55a" strokeWidth="4" />
    <path d="M478 151l27 12-27 2-7 16-7-3 2-18-19-12 6-4 22 8 10-12 7 3z" fill="#fff" />
  </svg>;
}

const globeLabels = {
  ru: { title: 'Куда можно поехать учиться', hint: 'Выбери страну на глобусе или в списке', more: 'О стране', close: 'Закрыть карточку' },
  ky: { title: 'Кайда окууга барса болот', hint: 'Өлкөнү глобустан же тизмеден танда', more: 'Өлкө жөнүндө', close: 'Карточканы жабуу' },
  en: { title: 'Where you can study', hint: 'Choose a country on the globe or from the list', more: 'About the country', close: 'Close country details' },
};

function Hero({ lang, copy }) {
  const [activeCountryId, setActiveCountryId] = useState(null);
  const [sceneReady, setSceneReady] = useState(false);
  const [hasWebGL] = useState(() => {
    try {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
      context?.getExtension('WEBGL_lose_context')?.loseContext();
      return Boolean(context);
    } catch {
      return false;
    }
  });
  const cardRef = useRef(null);
  const sceneHost = useRef(null);
  const activeCountry = countries.find((country) => country.id === activeCountryId);
  const labels = globeLabels[lang];
  useEffect(() => {
    if (!activeCountryId) return;
    cardRef.current?.scrollIntoView({ behavior: 'auto', block: 'center' });
  }, [activeCountryId]);
  useEffect(() => {
    if (!hasWebGL || !sceneHost.current) return undefined;
    if (!('IntersectionObserver' in window)) {
      setSceneReady(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setSceneReady(true);
        observer.disconnect();
      }
    }, { rootMargin: '150px' });
    observer.observe(sceneHost.current);
    return () => observer.disconnect();
  }, [hasWebGL]);
  return (
    <section id="top" className="hero chapter chapter--yellow">
      <div className="hero-copy">
        <h1>{copy.hero.title}</h1>
        <p className="hero-lead">{copy.hero.lead}</p>
        <a className="button button--black hero-cta-desktop" href="/test">{copy.hero.primary}<Arrow /></a>
        <a className="hero-secondary" href="/countries">{copy.hero.secondary}<Arrow /></a>
      </div>
      <div className="hero-map">
        <div className="hero-shape-wrap" ref={sceneHost}><GlobeFallback />{hasWebGL && sceneReady && <Suspense fallback={null}><CareerScene selectedId={activeCountryId} onCountrySelect={setActiveCountryId} /></Suspense>}</div>
        <div className="globe-prompt"><strong>{labels.title}</strong><span>{labels.hint}</span></div>
        <div className="globe-country-list" role="group" aria-label={labels.title}>
          {countries.map((country) => <button key={country.id} type="button" aria-pressed={activeCountryId === country.id} onClick={() => setActiveCountryId(country.id)}>{country.names[lang]}</button>)}
        </div>
        {activeCountry ? <article ref={cardRef} className="globe-country-card" aria-live="polite" aria-label={activeCountry.names[lang]}>
          <button type="button" className="globe-card-close" onClick={() => setActiveCountryId(null)} aria-label={labels.close}>×</button>
          <h2>{activeCountry.names[lang]}</h2>
          <dl>
            <div><dt>{copy.destinations.tuition}</dt><dd>{activeCountry.tuition[lang]}</dd></div>
            <div><dt>{copy.destinations.living}</dt><dd>{activeCountry.living[lang]}</dd></div>
            <div><dt>{copy.destinations.universities}</dt><dd>{activeCountry.universities.length}</dd></div>
          </dl>
          <a href={`/countries/${activeCountry.id}`}>{labels.more}<Arrow /></a>
        </article> : null}
      </div>
      <a className="button button--black hero-cta-mobile" href="/test">{copy.hero.primary}<Arrow /></a>
    </section>
  );
}

function RouteSection({ copy }) {
  const images = ['/italy.jpg', '/taiwan.jpg', '/malaysia.jpg'];
  const colors = ['var(--lime)', 'var(--sky)', 'var(--blue)'];
  return (
    <section className="route-section chapter chapter--stone" aria-labelledby="route-title">
      <div className="section-heading route-heading">
        <h2 id="route-title">{copy.approach.title}</h2>
        <p>{copy.approach.intro}</p>
      </div>
      <div className="route-tiles">
        {copy.approach.steps.map((step, index) => (
          <Reveal className={`route-step route-step--${index + 1}`} key={step.title} delay={index * 0.08}>
            <div className="route-photo" style={{ '--tile': colors[index] }}><img src={asset(images[index])} alt="" loading="lazy" /></div>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function TypeSection({ lang, copy }) {
  const profiles = riasec[lang];
  return (
    <section id="types" className="types-section chapter chapter--black" aria-labelledby="types-title">
      <div className="types-intro">
        <h2 id="types-title">{copy.types.title}</h2>
        <p>{copy.types.intro}</p>
      </div>
      <div className="type-bands">
        {TYPE_ORDER.map((type, index) => (
          <Reveal key={type} delay={index * 0.04}>
            <article className={`type-band type-band--${type}`} style={{ '--band': typePalette[type] }}>
              <strong>{type}</strong>
              <div><h3>{profiles[type].name}</h3><p>{profiles[type].oneLine}</p></div>
              <p>{profiles[type].summary}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function PresentationViewer({ country, lang, onClose }) {
  const [slide, setSlide] = useState(1);
  const [loading, setLoading] = useState(true);
  const total = country.presentation.slides;
  const countryName = country.names[lang];
  const next = useCallback(() => setSlide((value) => Math.min(total, value + 1)), [total]);
  const previous = useCallback(() => setSlide((value) => Math.max(1, value - 1)), []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') next();
      if (event.key === 'ArrowLeft') previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, onClose, previous]);

  useEffect(() => setLoading(true), [slide]);

  return (
    <div className="viewer-overlay" role="dialog" aria-modal="true" aria-label={`${countryName} presentation`} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="viewer-panel">
        <div className="viewer-header"><div><strong>{countryName}</strong><span>{slide} / {total}</span></div><button type="button" onClick={onClose} aria-label="Close"><CloseIcon /></button></div>
        <div className="viewer-stage">
          <button type="button" className="viewer-arrow viewer-arrow--left" onClick={previous} disabled={slide === 1} aria-label="Previous slide"><Arrow back /></button>
          {loading ? <div className="viewer-loading" aria-label="Loading" /> : null}
          <img src={asset(`${country.presentation.folder}/${slide}.jpg`)} alt={`${countryName}, slide ${slide}`} onLoad={() => setLoading(false)} />
          <button type="button" className="viewer-arrow viewer-arrow--right" onClick={next} disabled={slide === total} aria-label="Next slide"><Arrow /></button>
        </div>
      </div>
    </div>
  );
}

function CountryModal({ country, lang, copy, onClose, onPresentation }) {
  const name = country.names[lang];
  const message = countryInterestMessage(lang, name);

  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="country-title" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="country-modal">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        <img className="country-modal-photo" src={asset(country.image)} alt={name} />
        <div className="country-modal-body">
          <h2 id="country-title">{name}</h2>
          <div className="country-facts">
            <div><span>{copy.destinations.tuition}</span><strong>{country.tuition[lang]}</strong></div>
            <div><span>{copy.destinations.living}</span><strong>{country.living[lang]}</strong></div>
            <div><span>{copy.destinations.grants}</span><strong>{country.grants[lang]}</strong></div>
          </div>
          <div className="country-universities"><h3>{copy.destinations.universities}</h3><ul>{country.universities.map((university) => <li key={university}>{university}</li>)}</ul></div>
          <div className="modal-actions">
            {country.presentation ? <button type="button" className="button button--soft" onClick={() => onPresentation(country)}>{copy.destinations.presentation}</button> : null}
            <a className="button button--soft" href={`/countries/${country.id}`}>{globeLabels[lang].more}<Arrow /></a>
            <a className="button button--black" href={`https://wa.me/${WHATSAPP}?text=${message}`} target="_blank" rel="noreferrer">{copy.destinations.ask}</a>
          </div>
        </div>
      </div>
    </div>
  );
}

function PrivacyModal({ copy, onClose }) {
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="privacy-title" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="privacy-modal"><button type="button" className="modal-close" onClick={onClose} aria-label="Close"><CloseIcon /></button><h2 id="privacy-title">{copy.privacyTitle}</h2><p>{copy.privacyText}</p></div>
    </div>
  );
}

function DestinationSection({ lang, copy, onSelect }) {
  const strips = ['var(--blue)', 'var(--blue-deep)', 'var(--blue)', 'var(--blue-deep)', 'var(--blue)', 'var(--blue-deep)'];
  return (
    <section id="destinations" className="destinations-section chapter chapter--coral" aria-labelledby="destinations-title">
      <div className="section-heading section-heading--split">
        <h2 id="destinations-title">{copy.destinations.title}</h2><p>{copy.destinations.intro}</p>
      </div>
      <div className="destination-gallery">
        {countries.map((country, index) => (
          <Reveal key={country.id} id={country.id} className="destination-tile" delay={(index % 3) * 0.06}>
            <button type="button" onClick={() => onSelect(country)} aria-label={`${copy.destinations.explore}: ${country.names[lang]}`}>
              <img src={asset(country.image)} alt={country.names[lang]} loading="lazy" />
              <span className="destination-label" style={{ '--strip': strips[index] }}><strong>{country.names[lang]}</strong><span>{copy.destinations.explore}</span></span>
            </button>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const countryPageLabels = {
  ru: { back: 'Все страны', study: 'Обучение в', universities: 'Университеты из презентаций', allUniversities: 'Смотреть университеты', note: 'Стоимость и условия зависят от программы и года поступления. Консультант уточнит актуальные варианты.' },
  ky: { back: 'Бардык өлкөлөр', study: 'Окуу өлкөсү:', universities: 'Презентациялардагы университеттер', allUniversities: 'Университеттерди көрүү', note: 'Баалар жана шарттар программага жана кабыл алуу жылына жараша өзгөрөт. Кеңешчи актуалдуу варианттарды тактайт.' },
  en: { back: 'All countries', study: 'Study in', universities: 'Universities in our presentations', allUniversities: 'View universities', note: 'Costs and admission terms depend on the programme and intake year. An adviser will confirm current options.' },
};

function countryInterestMessage(lang, name) {
  const text = lang === 'ky'
    ? `Салам! Мага ушул өлкөдө окуу тууралуу маалымат керек: ${name}.`
    : lang === 'ru'
      ? `Здравствуйте! Меня интересует обучение в стране: ${name}.`
      : `Hello! I am interested in studying in ${name}.`;
  return encodeURIComponent(text);
}

function CountryPage({ country, lang, copy, onPresentation }) {
  const labels = countryPageLabels[lang];
  const name = country.names[lang];
  const message = countryInterestMessage(lang, name);
  return <>
    <section className="country-page-hero chapter" id="top">
      <div className="country-page-heading">
        <a href="/countries" className="country-back"><Arrow back />{labels.back}</a>
        <p>{labels.study}</p>
        <h1>{name}</h1>
        <span>{copy.destinations.intro}</span>
      </div>
      <img src={asset(country.image)} alt={name} />
    </section>
    <section className="country-page-body chapter" aria-label={name}>
      <div className="country-page-facts">
        <div><span>{copy.destinations.tuition}</span><strong>{country.tuition[lang]}</strong></div>
        <div><span>{copy.destinations.living}</span><strong>{country.living[lang]}</strong></div>
        <div><span>{copy.destinations.grants}</span><strong>{country.grants[lang]}</strong></div>
      </div>
      <p className="country-page-note">{labels.note}</p>
      <div className="country-page-universities">
        <div><h2>{labels.universities}</h2><a href={`/universities#study-${country.id}`}>{labels.allUniversities}<Arrow /></a></div>
        <ul>{country.universities.map((university) => <li key={university}>{university}</li>)}</ul>
      </div>
      <div className="country-page-actions">
        {country.presentation ? <button type="button" className="button button--soft" onClick={() => onPresentation(country)}>{copy.destinations.presentation}<Arrow /></button> : null}
        <a className="button button--black" href={`https://wa.me/${WHATSAPP}?text=${message}`} target="_blank" rel="noreferrer">{copy.destinations.ask}<Arrow /></a>
      </div>
    </section>
  </>;
}

function ExamsSection({ copy }) {
  return (
    <section id="exams" className="exams-section chapter chapter--green" aria-labelledby="exams-title">
      <div className="section-heading section-heading--split"><h2 id="exams-title">{copy.exams.title}</h2><p>{copy.exams.intro}</p></div>
      <div className="exam-poster-list">
        {copy.exams.cards.map((exam, index) => (
          <Reveal key={exam.title} delay={index * 0.05}>
            <article className="exam-poster-line">
              <h3>{exam.title}</h3>
              <div><p>{exam.text} {copy.exams.target}: {exam.score}</p></div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function CtaSection({ copy }) {
  return (
    <section className="cta-section chapter chapter--sky" aria-labelledby="cta-title">
      <div className="cta-copy"><h2 id="cta-title">{copy.cta.title}</h2><p>{copy.cta.text}</p></div>
      <div className="consult-panel" data-ui>
        <p>{copy.quiz.resultTitle}</p>
        <div className="consult-code"><span>R</span><span>I</span><span>A</span></div>
        <p>{copy.quiz.disclaimer}</p>
        <a className="button button--black" href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">{copy.cta.button}<Arrow /></a>
      </div>
    </section>
  );
}

function Footer({ copy, onPrivacy }) {
  return (
    <footer className="site-footer chapter chapter--blue">
      <div className="footer-top"><Brand inverse /><p><a href="https://2gis.kg/bishkek/geo/70030076176589250" target="_blank" rel="noreferrer">{copy.footer.address}</a><br />{copy.footer.hours}</p><a className="footer-back" href="#top" aria-label="Back to top">↑</a></div>
      <div className="footer-contact"><p>{copy.footer.text}</p><a href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noreferrer">+996 709 694 959</a></div>
      <div className="footer-meta"><button type="button" onClick={onPrivacy}>{copy.footer.privacy}</button><a href="https://www.instagram.com/consulteam.kg/" target="_blank" rel="noreferrer">Instagram</a><DeveloperMark /><span>{copy.footer.rights}</span></div>
    </footer>
  );
}

const pageTitles = {
  ru: { route: 'Как мы помогаем', types: 'Найди свой тип', countries: 'Страны и возможности', exams: 'Подготовка к экзаменам', test: 'Тест по выбору профессии' },
  ky: { route: 'Кантип жардам беребиз', types: 'Өз тибиңди тап', countries: 'Өлкөлөр жана мүмкүнчүлүктөр', exams: 'Экзаменге даярдык', test: 'Кесип тандоо тести' },
  en: { route: 'How we help', types: 'Find your type', countries: 'Countries and opportunities', exams: 'Exam preparation', test: 'Career orientation test' },
};

function PageIntro({ title, lead, number }) {
  return <section className="page-intro chapter" id="top"><span className="page-intro-number">{number} / CONSULTEAM</span><h1>{title}</h1><p>{lead}</p></section>;
}

function PageLinks({ lang }) {
  const items = {
    ru: [['/how-it-works', '01', 'Путь к обучению', 'Узнай, как мы помогаем выбрать направление и подготовиться.'], ['/types', '02', 'Шесть типов интересов', 'Изучи сильные стороны и подходящие профессии.'], ['/countries', '03', 'Страны обучения', 'Сравни варианты и стоимость обучения.'], ['/universities', '04', 'Университеты', 'Изучи учебные заведения и подходящие направления.'], ['/exams', '05', 'Экзамены', 'Подготовься к языковым тестам.']],
    ky: [['/how-it-works', '01', 'Окууга жол', 'Багыт тандоого жана даярданууга кантип жардам беребиз.'], ['/types', '02', 'Алты кызыгуу тиби', 'Күчтүү жактарыңды жана кесиптерди изилде.'], ['/countries', '03', 'Окуу өлкөлөрү', 'Варианттарды жана окуу баасын салыштыр.'], ['/universities', '04', 'Университеттер', 'Окуу жайларын жана ылайыктуу багыттарды изилде.'], ['/exams', '05', 'Экзамендер', 'Тил сынактарына даярдан.']],
    en: [['/how-it-works', '01', 'Your study path', 'See how we help you choose and prepare.'], ['/types', '02', 'Six interest types', 'Explore strengths and career options.'], ['/countries', '03', 'Study destinations', 'Compare your options and costs.'], ['/universities', '04', 'Universities', 'Explore institutions and study fields.'], ['/exams', '05', 'Exams', 'Prepare for language tests.']],
  };
  return <section className="page-links chapter"><div className="page-links-heading"><span>EXPLORE</span><h2>{lang === 'ky' ? 'Кийинки кадамың' : lang === 'ru' ? 'Выбери следующий шаг' : 'Choose your next step'}</h2></div><div className="page-links-grid">{items[lang].map(([href, number, title, lead]) => <a className="page-link" href={href} key={href}><span>{number}</span><h3>{title}</h3><p>{lead}</p><b aria-hidden="true">↗</b></a>)}</div></section>;
}

export default function App() {
  const [lang, setLang] = useState(() => {
    try {
      const saved = window.localStorage.getItem(LANGUAGE_KEY);
      return ['ky', 'ru', 'en'].includes(saved) ? saved : 'ru';
    } catch {
      return 'ru';
    }
  });
  const [selectedCountry, setSelectedCountry] = useState(null);
  const [presentation, setPresentation] = useState(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [submission, setSubmission] = useState(null);
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  const countryPage = countries.find((country) => path === `/countries/${country.id}`);
  const copy = content[lang];

  useEffect(() => {
    document.documentElement.lang = lang === 'ky' ? 'ky' : lang;
    if (path === '/cases') document.title = `${casesLabels[lang].nav} — Consulteam`;
    try { window.localStorage.setItem(LANGUAGE_KEY, lang); } catch { /* Browsers may disable storage. */ }
  }, [lang, path]);

  useEffect(() => {
    const modalOpen = Boolean(selectedCountry || presentation || privacyOpen);
    document.body.classList.toggle('modal-open', modalOpen);
    return () => document.body.classList.remove('modal-open');
  }, [selectedCountry, presentation, privacyOpen]);

  const openPresentation = (country) => {
    setSelectedCountry(null);
    setPresentation(country);
  };

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header lang={lang} setLang={setLang} copy={copy} />
      <main id="main">
        {path === '/' && <><Hero lang={lang} copy={copy} /><CasesPreview lang={lang} /><PageLinks lang={lang} /><CtaSection copy={copy} /></>}
        {path === '/how-it-works' && <><PageIntro title={pageTitles[lang].route} lead={copy.approach.intro} number="01" /><RouteSection copy={copy} /><CtaSection copy={copy} /></>}
        {path === '/types' && <><PageIntro title={pageTitles[lang].types} lead={copy.types.intro} number="02" /><TypeSection lang={lang} copy={copy} /><div className="page-end-cta chapter"><a href="/test" className="button button--black">{copy.hero.primary}<Arrow /></a></div></>}
        {path === '/test' && <><PageIntro title={pageTitles[lang].test} lead={copy.quiz.intro} number="TEST" />{submission ? <CareerQuiz lang={lang} copy={copy} submission={submission} onComplete={(scores) => saveProffTestResult(submission, scores)} /> : <Suspense fallback={<section className="test-gate chapter" aria-busy="true" />}><TestGate lang={lang} onRegistered={setSubmission} /></Suspense>}</>}
        {path === '/countries' && <><PageIntro title={pageTitles[lang].countries} lead={copy.destinations.intro} number="03" /><DestinationSection lang={lang} copy={copy} onSelect={setSelectedCountry} /><CtaSection copy={copy} /></>}
        {countryPage && <CountryPage country={countryPage} lang={lang} copy={copy} onPresentation={openPresentation} />}
        {path === '/universities' && <UniversityDirectory lang={lang} />}
        {path === '/cases' && <CasesPage lang={lang} />}
        {path === '/exams' && <><PageIntro title={pageTitles[lang].exams} lead={copy.exams.intro} number="04" /><ExamsSection copy={copy} /><CtaSection copy={copy} /></>}
        {!countryPage && !['/', '/how-it-works', '/types', '/test', '/countries', '/universities', '/cases', '/exams'].includes(path) && <><PageIntro title="404" lead={lang === 'ky' ? 'Барак табылган жок.' : lang === 'ru' ? 'Страница не найдена.' : 'Page not found.'} number="404" /><div className="page-end-cta chapter"><a href="/" className="button button--black">Consulteam <Arrow /></a></div></>}
      </main>
      <Footer copy={copy} onPrivacy={() => setPrivacyOpen(true)} />

      <AnimatePresence>
        {selectedCountry ? <CountryModal key="country-modal" country={selectedCountry} lang={lang} copy={copy} onClose={() => setSelectedCountry(null)} onPresentation={openPresentation} /> : null}
        {presentation ? <PresentationViewer key="presentation-viewer" country={presentation} lang={lang} onClose={() => setPresentation(null)} /> : null}
        {privacyOpen ? <PrivacyModal key="privacy-modal" copy={copy} onClose={() => setPrivacyOpen(false)} /> : null}
      </AnimatePresence>
    </>
  );
}
