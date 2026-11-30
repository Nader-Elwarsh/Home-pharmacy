import { render } from 'preact';
import { HashRouter } from 'react-router-dom';
import { App } from '@/app/App';
import { applyTheme, watchSystemTheme } from '@/app/theme';
import { installMicPass } from '@/components/input/micPass';
import { installDatePicker, installSearchHistory } from '@/components/input/searchHistoryDom';
import '@/styles/tokens.css';
import '@/styles/global.css';
import '@/styles/input.css';

applyTheme();
watchSystemTheme();
// طرق الإدخال من «الورشة الفنية» في كل الشاشات: ميكروفون جوه الخانات، وآخر عمليات البحث، وفتح منتقي التاريخ
installMicPass();
installSearchHistory();
installDatePicker();

// HashRouter: الروابط بتشتغل على أي استضافة (GitHub Pages) ومن غير نت
render(
  <HashRouter>
    <App />
  </HashRouter>,
  document.getElementById('root')!,
);
