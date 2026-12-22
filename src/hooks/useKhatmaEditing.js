import { useState } from 'react';

// كلمة مرور حذف الختمات (قفل بسيط لمنع الحذف العَرَضي، وليست حماية أمنية)
const KHATMA_DELETE_PASSWORD = '27956';

/**
 * إضافة ختمة وتعديل نيّتها وتاريخها ومشاركتها وحذفها. نُقل من App.jsx كما هو (الخطوة 9، 2026-12-22).
 * setKhatmaList من useKhitmaRecord، وهو يتولّى الرفع عند كل تغيير.
 */
export default function useKhatmaEditing({ setKhatmaList, closeKeyboard }) {
  const [showKhatmaInput, setShowKhatmaInput] = useState(false);
  const [khatmaIntentionInput, setKhatmaIntentionInput] = useState('');
  const [pendingKhatmaTime, setPendingKhatmaTime] = useState(null);
  const [editingKhatmaId, setEditingKhatmaId] = useState(null);
  const [sharingKhatmaId, setSharingKhatmaId] = useState(null);
  const [deletingKhatmaId, setDeletingKhatmaId] = useState(null);
  const [deleteKhatmaPassword, setDeleteKhatmaPassword] = useState('');
  const [deleteKhatmaError, setDeleteKhatmaError] = useState(false);

  const addKhatmaEntry = (intention) => {
    setKhatmaList(prev => [...prev, {
      id: String(pendingKhatmaTime),
      intention,
      timestamp: pendingKhatmaTime,
    }]);
    setShowKhatmaInput(false);
    setPendingKhatmaTime(null);
    setKhatmaIntentionInput('');
  };

  const handleSaveKhatma = () => {
    addKhatmaEntry(khatmaIntentionInput.trim());
  };

  const handleCancelKhatmaInput = () => {
    setShowKhatmaInput(false);
    setPendingKhatmaTime(null);
    setKhatmaIntentionInput('');
  };

  // changes: { intention, timestamp }. تعديل التاريخ يعيد ترتيب السجلّ، ويحفظ وقت التسجيل الأصلي
  // (recordedAt) لأن صفحات الختمة الجارية تُحسب منه (lastKhatmaTime).
  const saveEditKhatma = (id, { intention, timestamp }) => {
    setKhatmaList(prev => prev.map(k => {
      if (k.id !== id) return k;
      if (timestamp === k.timestamp) return { ...k, intention };
      return { ...k, intention, timestamp, recordedAt: k.recordedAt ?? k.timestamp };
    }).sort((a, b) => a.timestamp - b.timestamp));
    setEditingKhatmaId(null);
  };

  // حذف ختمة محميّ بكلمة مرور لمنع الحذف العَرَضي
  const requestDeleteKhatma = (id) => {
    setDeletingKhatmaId(id);
    setDeleteKhatmaPassword('');
    setDeleteKhatmaError(false);
  };

  const cancelDeleteKhatma = () => {
    closeKeyboard();
    setDeletingKhatmaId(null);
    setDeleteKhatmaPassword('');
    setDeleteKhatmaError(false);
  };

  const confirmDeleteKhatma = () => {
    if (deleteKhatmaPassword !== KHATMA_DELETE_PASSWORD) {
      setDeleteKhatmaError(true);
      setDeleteKhatmaPassword('');
      return;
    }
    setKhatmaList(prev => prev.filter(k => k.id !== deletingKhatmaId));
    cancelDeleteKhatma();
  };

  return {
    showKhatmaInput, setShowKhatmaInput, khatmaIntentionInput, setKhatmaIntentionInput, pendingKhatmaTime, setPendingKhatmaTime,
    editingKhatmaId, setEditingKhatmaId, sharingKhatmaId, setSharingKhatmaId,
    deletingKhatmaId, deleteKhatmaPassword, setDeleteKhatmaPassword, deleteKhatmaError, setDeleteKhatmaError,
    handleSaveKhatma, handleCancelKhatmaInput, saveEditKhatma,
    requestDeleteKhatma, cancelDeleteKhatma, confirmDeleteKhatma,
  };
}
