import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles/appScale.css'
import { applyScale, loadScale } from './utils/appScale'
import { startWebShell } from './utils/webShell'
import { startErrorLog } from './utils/errorLog'

// التطبيق نفسه: يُحمَّل بعد أن تُرسم شاشة البداية (main.jsx)
export function mountApp() {
  // حجم العرض قبل أوّل رسم، فلا يقفز التطبيق من حجم إلى آخر عند الفتح
  applyScale(loadScale())
  startWebShell()
  startErrorLog()   // سجلّ الأخطاء: يُرسل إلى الخادم تلقائياً، ويراه المالك في «سجل الأخطاء»

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
