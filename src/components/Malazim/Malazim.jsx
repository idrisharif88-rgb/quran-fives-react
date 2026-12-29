import Library from '../Library/Library';
import { LibraryShelfContext } from '../Library/libraryShelf';
import { MALAZIM_SHELF } from './malazimShelf';

// «ملازم السيد حسين» (المالك، 2026-12-29): ستّ سلاسل، كلّ سلسلة كتاب وكلّ درس باب.
// قسم وحده بإذنه (malazim)، وشاشاته شاشات المكتبة نفسها برفّ آخر، فكلّ ميزة تُضاف هناك تظهر هنا.
export default function Malazim({ onClose, backRef, canVoice }) {
  return (
    <LibraryShelfContext.Provider value={MALAZIM_SHELF}>
      <Library onClose={onClose} backRef={backRef} canVoice={canVoice} />
    </LibraryShelfContext.Provider>
  );
}
