import { createLibraryApi } from '../../utils/libraryApi';
import { createVoiceApi } from '../../utils/libraryVoiceApi';
import { createPlaces } from '../../utils/libraryPlaces';
import { createRecent } from '../../utils/libraryRecent';
import { LESSON_WORDS } from '../../utils/libraryText';

export const MALAZIM_TITLE = 'ملازم السيد حسين';

// عنوان الخادم والتخزين والكلمات؛ الشاشات كلّها من components/Library
export const MALAZIM_SHELF = {
  title: MALAZIM_TITLE,
  api: createLibraryApi('malazim'),
  voice: createVoiceApi('malazim'),
  places: createPlaces('quran-fives-malazim-places-v1'),
  recent: createRecent('quran-fives-malazim-recent-v1'),
  words: LESSON_WORDS,
};
