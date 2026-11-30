import { render } from 'preact';
import { HashRouter } from 'react-router-dom';
import { App } from '@/app/App';
import { applyTheme, watchSystemTheme } from '@/app/theme';
import '@/styles/tokens.css';
import '@/styles/global.css';

applyTheme();
watchSystemTheme();

// HashRouter: الروابط بتشتغل على أي استضافة (GitHub Pages) ومن غير نت
render(
  <HashRouter>
    <App />
  </HashRouter>,
  document.getElementById('root')!,
);
