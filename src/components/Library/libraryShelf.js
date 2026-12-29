import { createContext, useContext } from 'react';
import { libraryApi } from '../../utils/libraryApi';
import { createVoiceApi } from '../../utils/libraryVoiceApi';
import { libraryPlaces } from '../../utils/libraryPlaces';
import { libraryRecent } from '../../utils/libraryRecent';
import { LIBRARY_WORDS } from '../../utils/libraryText';

// «الرفّ»: ما يختلف بين قسمين يستعملان شاشات المكتبة نفسها (المالك، 2026-12-29: بلا نسخ للكود).
// المكتبة هي الافتراضي، و«ملازم السيد حسين» تضع رفّها (components/Malazim/malazimShelf.js).
export const LIBRARY_SHELF = {
  title: 'المكتبة',
  api: libraryApi,
  voice: createVoiceApi('library'),
  places: libraryPlaces,
  recent: libraryRecent,
  words: LIBRARY_WORDS,
};

export const LibraryShelfContext = createContext(LIBRARY_SHELF);
export const useShelf = () => useContext(LibraryShelfContext);
