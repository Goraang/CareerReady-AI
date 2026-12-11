'use client';

import { useEffect, useState } from 'react';

export default function ThemeToggle({ sidebar = false }: { sidebar?: boolean }) {
  const [light, setLight] = useState(false);

  useEffect(() => {
    const syncTheme = () => {
      const useLight = localStorage.getItem('careerready-theme') === 'light';
      setLight(useLight);
      document.documentElement.classList.toggle('light', useLight);
    };
    syncTheme();
    window.addEventListener('careerready-theme-change', syncTheme);
    return () => window.removeEventListener('careerready-theme-change', syncTheme);
  }, []);

  const toggle = () => {
    const next = !light;
    setLight(next);
    document.documentElement.classList.toggle('light', next);
    localStorage.setItem('careerready-theme', next ? 'light' : 'dark');
    window.dispatchEvent(new Event('careerready-theme-change'));
  };

  return <button className={sidebar ? 'sidebar-theme-toggle' : 'theme-toggle'} type="button" onClick={toggle} aria-label={light ? 'Use dark mode' : 'Use light mode'}><span aria-hidden="true">{light ? '◐' : '☀'}</span>{light ? 'Dark mode' : 'Light mode'}</button>;
}
