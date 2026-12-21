import React, { useState, useEffect, Component } from 'react';
import QRCode from 'react-qr-code';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { encodeQrPayload, decodeQrPayload } from '../utils/qrPayload';
import './QRSync.css';

// معالجة مشكلة توافق استيراد مكتبة QR مع خادم Vite
const SafeQRCode = typeof QRCode === 'function' ? QRCode : (QRCode && QRCode.default ? QRCode.default : null);

// دالة لتشغيل صوت رنين (Beep) عند التقاط الكود بنجاح
const playSuccessBeep = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    
    const playNote = (freq, startTime, duration) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.3, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
      osc.connect(gain);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    const now = ctx.currentTime;
    playNote(880, now, 0.1);
    playNote(1175, now + 0.15, 0.15);
  } catch { /* no sound */ }
};

const QRSync = ({ appState, onRestore, onClose }) => {
  const [mode, setMode] = useState(null); // يبدأ بدون وضع محدد لانتظار اختيار المستخدم
  const [error, setError] = useState('');
  const [isCameraStarted, setIsCameraStarted] = useState(false);

  // الحمولة: موضع القراءة والمثبّتات فقط بترميز مضغوط — رمز قليل المربّعات سهل المسح
  const payload = encodeQrPayload(appState);

  // Effect لطلب الصلاحية فقط عند الدخول لوضع المسح
  useEffect(() => {
    if (mode === 'scan') {
      if (window.AndroidApp && window.AndroidApp.requestCameraPermission) {
        window.AndroidApp.requestCameraPermission();
      }
    }
  }, [mode]);

  // Effect لتشغيل الكاميرا فقط بعد موافقة المستخدم وضغطه على الزر
  useEffect(() => {
    let scanner = null;
    let isMounted = true;
    if (mode === 'scan' && isCameraStarted) {
      const timer = setTimeout(() => {
        if (!isMounted) return;
        try {
          // كاشف الباركود الأصلي للنظام (BarcodeDetector) وحصر البحث في QR يُضبطان هنا
          // في المُنشئ — وضعهما في إعدادات start() يُتجاهَل بصمت.
          scanner = new Html5Qrcode("qr-reader", {
            formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
            experimentalFeatures: { useBarCodeDetectorIfSupported: true },
            verbose: false,
          });
          let handled = false;

          scanner.start(
            { facingMode: "environment" },
            {
              fps: 15,
              // مربّع المسح: 80% من أقصر ضلع — يحصر التحليل في وسط الصورة
              qrbox: (w, h) => {
                const side = Math.floor(Math.min(w, h) * 0.8);
                return { width: side, height: side };
              },
              // دقّة عالية وتركيز مستمر: الدقّة الافتراضية (640×480) لا تُظهر المربّعات الصغيرة
              videoConstraints: {
                facingMode: "environment",
                width: { ideal: 1920 },
                height: { ideal: 1080 },
                advanced: [{ focusMode: "continuous" }],
              },
            },
            (decodedText) => {
              if (handled) return;
              const data = decodeQrPayload(decodedText);
              if (!data) {
                if (isMounted) setError('هذا الرمز ليس من التطبيق. وجّه الكاميرا نحو رمز «إنشاء QR».');
                return;
              }
              handled = true;
              playSuccessBeep();
              scanner.stop()
                .then(() => scanner.clear())
                .catch(() => {})
                .finally(() => onRestore(data));
            },
            () => { /* إطار بلا رمز — المسح مستمر */ }
          ).catch((err) => {
            console.error("Camera start error:", err);
            if (isMounted) setError('تعذر فتح الكاميرا، يرجى التأكد من إعطاء الصلاحية.');
          });
        } catch (e) {
          console.error("Scanner Error:", e);
          if (isMounted) setError('تعذر تهيئة الكاميرا.');
        }
      }, 100);

      return () => {
        isMounted = false;
        clearTimeout(timer);
        if (scanner) {
          try {
            scanner.stop().then(() => scanner.clear()).catch(() => {});
          } catch {
            // Ignore cleanup errors
          }
        }
      };
    }
  // تم إزالة onRestore وإضافة isCameraStarted لمنع إعادة تشغيل الكاميرا مع وميض التطبيق
  }, [mode, isCameraStarted]);

  return (
    <div className="audio-settings-overlay qr-overlay" dir="rtl">
      <div className="audio-settings-card qr-card qr-card-scroll">
        <h2 className="audio-settings-title">مزامنة الحالة عبر QR</h2>

        <div className="surah-count-mode-switch qr-modes">
          <button type="button" className={`khmasiyat-quiz-btn secondary ${mode === 'generate' ? 'active' : ''}`} onClick={() => { setMode('generate'); setError(''); setIsCameraStarted(false); }}>
            إنشاء QR
          </button>
          <button type="button" className={`khmasiyat-quiz-btn secondary ${mode === 'scan' ? 'active' : ''}`} onClick={() => { setMode('scan'); setError(''); setIsCameraStarted(false); }}>
            مسح QR
          </button>
        </div>

        {!mode && (
          <div className="qr-col qr-box">
            <p className="qr-text">
              اختر <strong>إنشاء QR</strong> لعرض باركود ومشاركة تقدمك مع جهاز آخر.
            </p>
            <p className="qr-text">
              أو اختر <strong>مسح QR</strong> لفتح الكاميرا واستعادة بياناتك.
            </p>
          </div>
        )}

        {mode === 'generate' && (
          <div className="qr-col">
            <p className="qr-hint">امسح هذا الرمز من جهاز آخر لنقل موضع القراءة والمثبّتات. العدادات والملاحظات تنتقل بالمزامنة السحابية.</p>
            <div className="qr-code">
              {SafeQRCode ? (
                <SafeQRCode value={payload} size={256} level="M" className="qr-code-svg" />
              ) : (
                <p className="qr-error">يجب إعادة تشغيل الخادم (Vite) لتحميل المكتبة</p>
              )}
            </div>
          </div>
        )}

        {mode === 'scan' && (
          <div className="qr-col">
            <p className="qr-hint">قم بتوجيه الكاميرا نحو رمز QR لاستعادة الحالة.</p>
            
            {!isCameraStarted ? (
              <div className="qr-col qr-box qr-box-camera">
                <p className="qr-text qr-text-sm">
                  إذا ظهرت لك رسالة تطلب الإذن باستخدام الكاميرا، <br/>يرجى <strong>الموافقة عليها</strong> أولاً.
                </p>
                <button type="button" className="khmasiyat-quiz-btn" onClick={() => setIsCameraStarted(true)}>
                  فتح الكاميرا للمسح
                </button>
              </div>
            ) : (
              <>
                <div id="qr-reader" className="qr-reader"></div>
                {error && (
                  <div className="qr-col qr-retry">
                    <p className="qr-error">{error}</p>
                    <button type="button" className="khmasiyat-quiz-btn secondary" onClick={() => { setIsCameraStarted(false); setError(''); }}>إعادة المحاولة</button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        <div className="audio-settings-actions qr-actions">
          <button type="button" className="khmasiyat-quiz-btn secondary qr-wide" onClick={onClose}>إغلاق</button>
        </div>
      </div>
    </div>
  );
};


// إضافة حماية موضعية (Local Error Boundary) لعرض سبب الخطأ في نافذة صغيرة بدلاً من الشاشة الحمراء
class QRSyncWrapper extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMsg: error.toString() };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="audio-settings-overlay qr-overlay" dir="rtl">
          <div className="audio-settings-card qr-card">
            <h2 className="audio-settings-title qr-error-title">خطأ في المكون</h2>
            <p className="qr-error-detail">{this.state.errorMsg}</p>
            <button type="button" className="khmasiyat-quiz-btn secondary qr-wide qr-actions" onClick={this.props.onClose}>إغلاق</button>
          </div>
        </div>
      );
    }
    return <QRSync {...this.props} />;
  }
}

export default QRSyncWrapper;