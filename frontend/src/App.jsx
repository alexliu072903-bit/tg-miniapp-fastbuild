import React, { useState } from 'react';
import { buildMiniAppLink } from './lib/links.mjs';
import { calculateResult, demoMatrix, demoTypes } from './optional/quiz.mjs';

const copy = {
  en: { title: 'Mini App starter', intro: 'A small bilingual example. The quiz below is optional.', quiz: 'Try the optional quiz', choiceA: 'Explore a new idea', choiceB: 'Build something useful', result: 'Example result', restart: 'Back to the app', loading: 'Calculating…', failure: 'No result. Try again.' },
  ru: { title: 'Пример Mini App', intro: 'Небольшой двуязычный пример. Тест ниже необязателен.', quiz: 'Попробовать тест', choiceA: 'Исследовать новую идею', choiceB: 'Создать полезную вещь', result: 'Пример результата', restart: 'Вернуться', loading: 'Считаем…', failure: 'Нет результата. Попробуйте снова.' },
};
export default function App() {
  const [lang, setLang] = useState('en');
  const [page, setPage] = useState('home');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const text = copy[lang];
  const reset = () => { setPage('home'); setResult(null); setLoading(false); setError(''); };
  const selectLanguage = value => { setLang(value); reset(); };
  const finish = async answer => {
    setLoading(true); setError('');
    try {
      const value = await Promise.resolve(calculateResult({ Q1: answer }, demoMatrix, demoTypes));
      if (!value) throw new Error('no_result');
      setResult(value); setPage('result');
    } catch { setError(text.failure); }
    finally { setLoading(false); }
  };
  let shareUrl = '';
  try {
    if (import.meta.env.VITE_BOT_USERNAME) shareUrl = buildMiniAppLink({ botUsername: import.meta.env.VITE_BOT_USERNAME, kind: import.meta.env.VITE_MINI_APP_KIND || 'main', appName: import.meta.env.VITE_MINI_APP_NAME, startParameter: result?.code || '' });
  } catch { /* No invalid fallback link is shown. */ }
  return <main lang={lang}>
    <nav aria-label="Language"><button aria-pressed={lang === 'en'} onClick={() => selectLanguage('en')}>English</button><button aria-pressed={lang === 'ru'} onClick={() => selectLanguage('ru')}>Русский</button></nav>
    <h1>{text.title}</h1>
    {page === 'home' && <><p>{text.intro}</p><button onClick={() => setPage('quiz')}>{text.quiz}</button></>}
    {page === 'quiz' && <div><button disabled={loading} onClick={() => finish('A')}>{text.choiceA}</button><button disabled={loading} onClick={() => finish('B')}>{text.choiceB}</button></div>}
    {loading && <p role="status">{text.loading}</p>}
    {error && <p role="alert">{error}</p>}
    {page === 'result' && result && <><h2>{text.result}: {result.code}</h2>{shareUrl && <a href={shareUrl}>{shareUrl}</a>}</>}
    {page !== 'home' && <button disabled={loading} onClick={reset}>{text.restart}</button>}
  </main>;
}
