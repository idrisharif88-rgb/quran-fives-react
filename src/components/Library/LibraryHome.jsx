import { counted, COUNTED } from '../../utils/libraryText';
import LibraryRecent from './LibraryRecent';
import LibraryContinue from './LibraryContinue';
import AddBookCard from './AddBook/AddBookCard';
import useLongPressCard from '../../hooks/useLongPressCard';
import { useShelf } from './libraryShelf';

// قبل البحث: «تابع القراءة»، تلميح، عمليات البحث السابقة، والكتب بأقسامها — الضغط على كتاب يحصر البحث فيه.
// المالك: بطاقة «أضف كتاباً» آخر «مؤلفات»، وضغطة طويلة على كتاب أضافه تفتح «عدّل / احذف».
export default function LibraryHome({ books, sections, places = [], onOpenPlace, onForgetPlace, recent, onSearch, onForget, onClear, onPickBook, isOwner, importJob, onAddBook, onBookMenu }) {
  const { words } = useShelf();
  const press = useLongPressCard((b) => onBookMenu?.(b));
  return (
    <div className="library-home">
      <LibraryContinue places={places} onOpen={onOpenPlace} onForget={onForgetPlace} />
      <p className="library-tip">اكتب كلمة أو أكثر. التشكيل لا يلزم، و«الصلاة» تجد «بالصلاة» و«والصلاة». أو اختر كتاباً لتبحث فيه وحده.</p>
      <LibraryRecent recent={recent} onSearch={onSearch} onForget={onForget} onClear={onClear} />
      {sections.map((s) => {
        const inSection = books.filter((b) => b.section === s.id);
        const addHere = isOwner && s.id === 'mine';
        if (!inSection.length && !addHere) return null;
        return (
          <section key={s.id} className="library-shelf">
            <h3>{s.name}<span>{counted(inSection.length, COUNTED.books)}</span></h3>
            <div className="library-cards">
              {inSection.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className="library-card"
                  {...(isOwner && b.uploaded ? press(b, () => onPickBook(b.id)) : { onClick: () => onPickBook(b.id) })}
                >
                  <b>{b.name}</b>
                  {(b.by || b.private) && <small>{b.private ? '🔒 خاصّ' : ''}{b.private && b.by ? ' · ' : ''}{b.by}</small>}
                  {b.vols > 0 && <small>{counted(b.vols, words.volumes)}</small>}
                </button>
              ))}
              {addHere && <AddBookCard job={importJob} onClick={onAddBook} />}
            </div>
          </section>
        );
      })}
    </div>
  );
}
