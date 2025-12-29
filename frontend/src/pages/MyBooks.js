import { useState, useEffect } from "react";
import { getUserBooks, deleteBook } from "../firebase/books";
import { Link } from "react-router-dom";
import { Pencil, Trash2, Plus } from "lucide-react";
import BookCard from "../components/BookCard";
import { Button } from "../components/ui/button";
import { toast } from "sonner";
import { useLanguage } from "../contexts/LanguageContext";

const MyBooks = ({ user }) => {
  const { t, language } = useLanguage();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchMyBooks();
    }
  }, [user]);

  const fetchMyBooks = async () => {
    try {
      const result = await getUserBooks(user.id);
      if (result.success) {
        setBooks(result.books);
      }
    } catch (error) {
      toast.error(t('error'));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (bookId) => {
    const confirmMsg = language === 'az' ? 'Bu kitabı silmək istədiyinizə əminsiniz?' : 
                       language === 'en' ? 'Are you sure you want to delete this book?' :
                       'Вы уверены, что хотите удалить эту книгу?';
    if (!window.confirm(confirmMsg)) {
      return;
    }

    try {
      const result = await deleteBook(bookId);
      if (result.success) {
        toast.success(t('bookDeleted'));
        setBooks(books.filter(b => b.id !== bookId));
      } else {
        toast.error(t('error'));
      }
    } catch (error) {
      toast.error(t('error'));
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">{t('loading')}</div>;
  }

  return (
    <div className="min-h-screen px-6 md:px-12 lg:px-24 py-12">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-serif font-semibold">
            {t('myBooks')}
          </h1>
          <Link to="/upload">
            <Button className="rounded-full">
              <Plus className="h-4 w-4 mr-2" />
              {t('newBook')}
            </Button>
          </Link>
        </div>

        {books.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-lg text-muted-foreground mb-4">
              {t('noBooks')}
            </p>
            <Link to="/upload">
              <Button className="rounded-full">
                {t('uploadFirstBook')}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {books.map(book => (
              <div key={book.id} className="relative group">
                <BookCard book={book} />
                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Link to={`/edit-book/${book.id}`}>
                    <Button size="sm" variant="secondary" className="rounded-full">
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button 
                    size="sm" 
                    variant="destructive" 
                    className="rounded-full"
                    onClick={() => handleDelete(book.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBooks;
