import { expect, it } from 'vitest';
import { chunkPath, textMark } from './libraryVoiceApi';

it('عنوان الصوت يتغيّر بتغيّر النصّ، ولو بقي رقم القطعة', () => {
  expect(chunkPath(32, 1, 'Charon', 'نصّ أوّل')).not.toBe(chunkPath(32, 1, 'Charon', 'نصّ آخر'));
  expect(chunkPath(32, 1, 'Charon', 'نصّ أوّل')).toBe(chunkPath(32, 1, 'Charon', 'نصّ أوّل'));
  expect(chunkPath(32, 1, 'Charon', 'نصّ')).toContain('32/1?split=2&voice=Charon&t=');
});

it('البصمة تفرّق بين نصوص متقاربة', () => {
  const marks = new Set(Array.from({ length: 5000 }, (_, i) => textMark(`قطعة رقم ${i} من الكتاب`)));
  expect(marks.size).toBe(5000);
});
