import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getBook, updateBook } from "../firebase/books";
import { uploadFile } from "../firebase/storage";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { toast } from "sonner";
import { useLanguage } from "../contexts/LanguageContext";

const CATEGORIES = ["Kitab", "PDF Kitab", "2-ci əl kitab"];

const EditBook = ({ user }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("az");
  const [formData, setFormData] = useState({
    title_az: "", title_en: "", title_ru: "",
    author_az: "", author_en: "", author_ru: "",
    description_az: "", description_en: "", description_ru: "",
    category: "", price: "", is_paid: false
  });
  const [newCoverImage, setNewCoverImage] = useState(null);
  const [newPdfFile, setNewPdfFile] = useState(null);

  useEffect(() => {
    fetchBook();
  }, [id]);

  const fetchBook = async () => {
    try {
      const result = await getBook(id);
      if (result.success) {
        const book = result.book;
        // Check ownership
        if (book.user_id !== user?.id && user?.role !== 'admin') {
          toast.error('Bu kitabı redaktə etmə icazəniz yoxdur');
          navigate('/my-books');
          return;
        }
        setFormData({
          title_az: book.title_az || "",
          title_en: book.title_en || "",
          title_ru: book.title_ru || "",
          author_az: book.author_az || "",
          author_en: book.author_en || "",
          author_ru: book.author_ru || "",
          description_az: book.description_az || "",
          description_en: book.description_en || "",
          description_ru: book.description_ru || "",
          category: book.category || "",
          price: book.price || "",
          is_paid: book.is_paid || book.price > 0
        });
      } else {
        toast.error('Kitab tapılmadı');
        navigate('/my-books');
      }
    } catch (error) {
      toast.error('Kitab yüklənə bilmədi');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updateData = { ...formData };
      updateData.price = formData.is_paid ? parseFloat(formData.price) : 0;

      // Upload new files if provided
      if (newCoverImage) {
        toast.info('Yeni üz şəkli yüklənir...');
        const result = await uploadFile(newCoverImage, 'covers');
        if (result.success) {
          updateData.cover_image = result.url;
        }
      }

      if (newPdfFile) {
        toast.info('Yeni PDF yüklənir...');
        const result = await uploadFile(newPdfFile, 'pdfs');
        if (result.success) {
          updateData.pdf_file = result.url;
        }
      }

      const result = await updateBook(id, updateData);
      if (result.success) {
        toast.success('Kitab yeniləndi');
        navigate('/my-books');
      } else {
        toast.error('Kitab yenilənə bilmədi');
      }
    } catch (error) {
      toast.error('Kitab yenilənə bilmədi');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Yüklənir...</div>;
  }

  return (
    <div className="min-h-screen px-6 md:px-12 lg:px-24 py-20">
      <div className="max-w-4xl mx-auto space-y-8">
        <h1 className="text-4xl font-serif font-semibold">
          {language === 'az' ? 'Kitabı Redaktə Et' : language === 'en' ? 'Edit Book' : 'Редактировать Книгу'}
        </h1>
        
        <form onSubmit={handleSubmit} className="space-y-6 border border-border rounded-2xl p-8 bg-card">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="az">AZ</TabsTrigger>
              <TabsTrigger value="en">ENG</TabsTrigger>
              <TabsTrigger value="ru">RUS</TabsTrigger>
            </TabsList>
            
            {['az', 'en', 'ru'].map(lang => (
              <TabsContent key={lang} value={lang} className="space-y-4 mt-6">
                <div className="space-y-2">
                  <Label>Kitabın Adı</Label>
                  <Input
                    name={`title_${lang}`}
                    value={formData[`title_${lang}`]}
                    onChange={handleChange}
                    className="rounded-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Müəllif</Label>
                  <Input
                    name={`author_${lang}`}
                    value={formData[`author_${lang}`]}
                    onChange={handleChange}
                    className="rounded-full"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Təsvir</Label>
                  <Textarea
                    name={`description_${lang}`}
                    value={formData[`description_${lang}`]}
                    onChange={handleChange}
                    rows={4}
                    className="rounded-2xl"
                  />
                </div>
              </TabsContent>
            ))}
          </Tabs>
          
          <div className="space-y-4 pt-4 border-t border-border">
            <div className="space-y-2">
              <Label>Kateqoriya</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({...formData, category: v})}>
                <SelectTrigger className="rounded-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="is_paid"
                name="is_paid"
                checked={formData.is_paid}
                onChange={handleChange}
                className="rounded"
              />
              <Label htmlFor="is_paid" className="cursor-pointer">Pullu kitab</Label>
            </div>
            
            {formData.is_paid && (
              <div className="space-y-2">
                <Label>Qiymət (AZN)</Label>
                <Input
                  name="price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.price}
                  onChange={handleChange}
                  className="rounded-full"
                />
              </div>
            )}
            
            <div className="space-y-2">
              <Label>Yeni Üz Şəkli (optional)</Label>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setNewCoverImage(e.target.files[0])}
                className="rounded-full"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Yeni PDF (optional)</Label>
              <Input
                type="file"
                accept=".pdf"
                onChange={(e) => setNewPdfFile(e.target.files[0])}
                className="rounded-full"
              />
            </div>
          </div>
          
          <div className="flex gap-4">
            <Button type="submit" className="rounded-full" disabled={saving}>
              {saving ? 'Saxlanılır...' : 'Yadda Saxla'}
            </Button>
            <Button type="button" variant="outline" className="rounded-full" onClick={() => navigate('/my-books')}>
              Ləğv Et
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditBook;
