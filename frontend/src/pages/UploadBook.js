import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createBook } from "../firebase/books";
import { uploadFile } from "../firebase/storage";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { toast } from "sonner";
import { useLanguage } from "../contexts/LanguageContext";

// Sabit kateqoriyalar
const CATEGORIES = [
  { id: "kitab", name_az: "Kitab", name_en: "Book", name_ru: "Книга" },
  { id: "pdf_pullu", name_az: "PDF Kitab (Pullu)", name_en: "PDF Book (Paid)", name_ru: "PDF Книга (Платная)" },
  { id: "pdf_pulsuz", name_az: "PDF Kitab (Pulsuz)", name_en: "PDF Book (Free)", name_ru: "PDF Книга (Бесплатная)" },
  { id: "ikinci_el", name_az: "2-ci əl kitab", name_en: "Second Hand Book", name_ru: "Б/У книга" },
];

const UploadBook = ({ user }) => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title_az: "",
    title_en: "",
    title_ru: "",
    author_az: user?.account_type === "author" ? user?.name || "" : "",
    author_en: "",
    author_ru: "",
    description_az: "",
    description_en: "",
    description_ru: "",
    category: "",
    price: "",
    // Əlavə məlumatlar - optional
    publication_year: "",
    isbn: "",
    pages: "",
    publication_place_az: "",
    publication_place_en: "",
    publication_place_ru: "",
    publisher_az: "",
    publisher_en: "",
    publisher_ru: "",
    translator_az: "",
    translator_en: "",
    translator_ru: "",
    scientific_editor_az: "",
    scientific_editor_en: "",
    scientific_editor_ru: "",
    editor_az: "",
    editor_en: "",
    editor_ru: "",
    reviewer_az: "",
    reviewer_en: "",
    reviewer_ru: "",
  });
  const [pdfFile, setPdfFile] = useState(null);
  const [coverImage, setCoverImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("az");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  // Kateqoriyaya görə hansı sahələr lazımdır
  const needsPrice = () => {
    return ["kitab", "pdf_pullu", "ikinci_el"].includes(formData.category);
  };

  const needsFullPdf = () => {
    return formData.category === "pdf_pulsuz";
  };

  const needsCoverOnly = () => {
    return ["kitab", "ikinci_el"].includes(formData.category);
  };

  const isPaid = () => {
    return ["kitab", "pdf_pullu", "ikinci_el"].includes(formData.category);
  };

  const needsAdditionalInfo = () => {
    return ["kitab", "pdf_pullu"].includes(formData.category);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.title_az) {
      toast.error(t('titleRequired'));
      return;
    }
    
    if (!formData.author_az) {
      toast.error(t('authorRequired'));
      return;
    }

    if (!formData.category) {
      toast.error(language === 'az' ? 'Kateqoriya seçin' : 'Select category');
      return;
    }
    
    if (!coverImage) {
      toast.error(t('coverRequired'));
      return;
    }

    // Qiymət yoxlaması
    if (needsPrice() && (!formData.price || parseFloat(formData.price) <= 0)) {
      toast.error(language === 'az' ? 'Qiymət daxil edin' : 'Enter price');
      return;
    }
    
    // PDF yoxlaması
    if (needsFullPdf() && !pdfFile) {
      toast.error(language === 'az' ? 'Tam PDF fayl yükləyin' : 'Upload full PDF file');
      return;
    }

    setLoading(true);

    try {
      let pdfUrl = null;
      let coverUrl = null;

      // Upload cover image
      toast.info('Üz şəkli yüklənir...');
      const coverResult = await uploadFile(coverImage, 'covers');
      if (!coverResult.success) {
        throw new Error('Üz şəkli yüklənə bilmədi');
      }
      coverUrl = coverResult.url;

      // Upload full PDF for free PDF
      if (needsFullPdf() && pdfFile) {
        toast.info('PDF yüklənir...');
        const pdfResult = await uploadFile(pdfFile, 'pdfs');
        if (!pdfResult.success) {
          throw new Error('PDF yüklənə bilmədi');
        }
        pdfUrl = pdfResult.url;
      }

      // Calculate PDF size
      let pdfSize = null;
      if (pdfFile) {
        pdfSize = `${(pdfFile.size / (1024 * 1024)).toFixed(2)} MB`;
      }

      // Kateqoriya adını tap
      const categoryObj = CATEGORIES.find(c => c.id === formData.category);
      const categoryName = categoryObj ? categoryObj.name_az : formData.category;

      // Create book in Firestore
      const bookData = {
        title_az: formData.title_az,
        title_en: formData.title_en,
        title_ru: formData.title_ru,
        author_az: formData.author_az,
        author_en: formData.author_en,
        author_ru: formData.author_ru,
        description_az: formData.description_az,
        description_en: formData.description_en,
        description_ru: formData.description_ru,
        category: categoryName,
        category_id: formData.category,
        price: needsPrice() ? parseFloat(formData.price) : 0,
        is_paid: isPaid(),
        pdf_file: pdfUrl,
        cover_image: coverUrl,
        pdf_size: pdfSize,
        user_id: user.id,
        user_name: user.name,
        user_whatsapp: user.whatsapp || "",
        // Əlavə məlumatlar
        publication_year: formData.publication_year || null,
        isbn: formData.isbn || null,
        pages: formData.pages || null,
        publication_place_az: formData.publication_place_az || null,
        publication_place_en: formData.publication_place_en || null,
        publication_place_ru: formData.publication_place_ru || null,
        publisher_az: formData.publisher_az || null,
        publisher_en: formData.publisher_en || null,
        publisher_ru: formData.publisher_ru || null,
        translator_az: formData.translator_az || null,
        translator_en: formData.translator_en || null,
        translator_ru: formData.translator_ru || null,
        scientific_editor_az: formData.scientific_editor_az || null,
        scientific_editor_en: formData.scientific_editor_en || null,
        scientific_editor_ru: formData.scientific_editor_ru || null,
        editor_az: formData.editor_az || null,
        editor_en: formData.editor_en || null,
        editor_ru: formData.editor_ru || null,
        reviewer_az: formData.reviewer_az || null,
        reviewer_en: formData.reviewer_en || null,
        reviewer_ru: formData.reviewer_ru || null,
      };

      const result = await createBook(bookData);
      
      if (result.success) {
        toast.success('Kitab uğurla yükləndi!');
        navigate('/my-books');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      toast.error(error.message || 'Kitab yüklənə bilmədi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-6 md:px-12 lg:px-24 py-20">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-serif font-semibold mb-2">{t('uploadBook')}</h1>
          <p className="text-muted-foreground">
            {language === 'az' && 'Kitabınızı paylaşın və satışa çıxarın'}
            {language === 'en' && 'Share your book and put it up for sale'}
            {language === 'ru' && 'Поделитесь своей книгой и выставьте ее на продажу'}
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6 border border-border rounded-2xl p-8 bg-card">
          {/* Kateqoriya seçimi - ən üstdə */}
          <div className="space-y-2 p-4 bg-primary/5 rounded-xl">
            <Label htmlFor="category" className="text-lg font-medium">{t('category')} *</Label>
            <Select value={formData.category} onValueChange={(value) => setFormData({...formData, category: value})}>
              <SelectTrigger className="rounded-full text-base">
                <SelectValue placeholder={language === 'az' ? 'Kateqoriya seçin' : 'Select category'} />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {language === 'az' ? cat.name_az : language === 'en' ? cat.name_en : cat.name_ru}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {/* Kateqoriya izahı */}
            {formData.category && (
              <p className="text-sm text-muted-foreground mt-2">
                {formData.category === 'kitab' && (language === 'az' ? '📚 Fiziki kitab - Yalnız üz şəkli və qiymət tələb olunur. Əlavə məlumat daxil edə bilərsiniz.' : '📚 Physical book - Only cover image and price required. You can add additional info.')}
                {formData.category === 'pdf_pullu' && (language === 'az' ? '💰 Pullu PDF - Qiymət tələb olunur. Əlavə məlumat daxil edə bilərsiniz.' : '💰 Paid PDF - Price required. You can add additional info.')}
                {formData.category === 'pdf_pulsuz' && (language === 'az' ? '🆓 Pulsuz PDF - Tam PDF tələb olunur, qiymət yoxdur' : '🆓 Free PDF - Full PDF required, no price')}
                {formData.category === 'ikinci_el' && (language === 'az' ? '♻️ 2-ci əl kitab - Yalnız üz şəkli və qiymət tələb olunur' : '♻️ Second hand - Only cover image and price required')}
              </p>
            )}
          </div>

          {/* Language Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="az">AZ</TabsTrigger>
              <TabsTrigger value="en">ENG</TabsTrigger>
              <TabsTrigger value="ru">RUS</TabsTrigger>
            </TabsList>
            
            {/* Azerbaijani Tab */}
            <TabsContent value="az" className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label htmlFor="title_az">Kitabın Adı (Azərbaycan) *</Label>
                <Input id="title_az" name="title_az" type="text" value={formData.title_az} onChange={handleChange} required className="rounded-full" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="author_az">Müəllif (Azərbaycan) *</Label>
                <Input id="author_az" name="author_az" type="text" value={formData.author_az} onChange={handleChange} required className="rounded-full" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description_az">Təsvir (Azərbaycan)</Label>
                <Textarea id="description_az" name="description_az" value={formData.description_az} onChange={handleChange} rows={4} className="rounded-2xl" />
              </div>

              {/* Əlavə məlumatlar - Fiziki kitab və Pullu PDF üçün */}
              {needsAdditionalInfo() && (
                <div className="space-y-4 pt-4 mt-4 border-t border-border">
                  <h3 className="font-medium text-sm text-muted-foreground">
                    {language === 'az' ? 'Əlavə məlumatlar (məcburi deyil)' : 'Additional information (optional)'}
                  </h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="publication_place_az">Nəşr olunduğu yer</Label>
                    <Input id="publication_place_az" name="publication_place_az" type="text" value={formData.publication_place_az} onChange={handleChange} className="rounded-full" placeholder="Məsələn: Bakı" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="publisher_az">Nəşriyyat</Label>
                    <Input id="publisher_az" name="publisher_az" type="text" value={formData.publisher_az} onChange={handleChange} className="rounded-full" placeholder="Məsələn: Qanun Nəşriyyatı" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="translator_az">Tərcüməçi</Label>
                    <Input id="translator_az" name="translator_az" type="text" value={formData.translator_az} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="scientific_editor_az">Elmi redaktor</Label>
                    <Input id="scientific_editor_az" name="scientific_editor_az" type="text" value={formData.scientific_editor_az} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="editor_az">Redaktor</Label>
                    <Input id="editor_az" name="editor_az" type="text" value={formData.editor_az} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="reviewer_az">Rəyçi</Label>
                    <Input id="reviewer_az" name="reviewer_az" type="text" value={formData.reviewer_az} onChange={handleChange} className="rounded-full" />
                  </div>
                </div>
              )}
            </TabsContent>
            
            {/* English Tab */}
            <TabsContent value="en" className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label htmlFor="title_en">Book Title (English) - optional</Label>
                <Input id="title_en" name="title_en" type="text" value={formData.title_en} onChange={handleChange} className="rounded-full" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="author_en">Author (English) - optional</Label>
                <Input id="author_en" name="author_en" type="text" value={formData.author_en} onChange={handleChange} className="rounded-full" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description_en">Description (English) - optional</Label>
                <Textarea id="description_en" name="description_en" value={formData.description_en} onChange={handleChange} rows={4} className="rounded-2xl" />
              </div>

              {/* Əlavə məlumatlar - Fiziki kitab və Pullu PDF üçün */}
              {needsAdditionalInfo() && (
                <div className="space-y-4 pt-4 mt-4 border-t border-border">
                  <h3 className="font-medium text-sm text-muted-foreground">
                    Additional information (optional)
                  </h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="publication_place_en">Publication Place</Label>
                    <Input id="publication_place_en" name="publication_place_en" type="text" value={formData.publication_place_en} onChange={handleChange} className="rounded-full" placeholder="E.g: Baku" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="publisher_en">Publisher</Label>
                    <Input id="publisher_en" name="publisher_en" type="text" value={formData.publisher_en} onChange={handleChange} className="rounded-full" placeholder="E.g: Qanun Publishing" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="translator_en">Translator</Label>
                    <Input id="translator_en" name="translator_en" type="text" value={formData.translator_en} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="scientific_editor_en">Scientific Editor</Label>
                    <Input id="scientific_editor_en" name="scientific_editor_en" type="text" value={formData.scientific_editor_en} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="editor_en">Editor</Label>
                    <Input id="editor_en" name="editor_en" type="text" value={formData.editor_en} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="reviewer_en">Reviewer</Label>
                    <Input id="reviewer_en" name="reviewer_en" type="text" value={formData.reviewer_en} onChange={handleChange} className="rounded-full" />
                  </div>
                </div>
              )}
            </TabsContent>
            
            {/* Russian Tab */}
            <TabsContent value="ru" className="space-y-4 mt-6">
              <div className="space-y-2">
                <Label htmlFor="title_ru">Название книги (Русский) - необязательно</Label>
                <Input id="title_ru" name="title_ru" type="text" value={formData.title_ru} onChange={handleChange} className="rounded-full" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="author_ru">Автор (Русский) - необязательно</Label>
                <Input id="author_ru" name="author_ru" type="text" value={formData.author_ru} onChange={handleChange} className="rounded-full" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description_ru">Описание (Русский) - необязательно</Label>
                <Textarea id="description_ru" name="description_ru" value={formData.description_ru} onChange={handleChange} rows={4} className="rounded-2xl" />
              </div>

              {/* Əlavə məlumatlar - Fiziki kitab və Pullu PDF üçün */}
              {needsAdditionalInfo() && (
                <div className="space-y-4 pt-4 mt-4 border-t border-border">
                  <h3 className="font-medium text-sm text-muted-foreground">
                    Дополнительная информация (необязательно)
                  </h3>
                  
                  <div className="space-y-2">
                    <Label htmlFor="publication_place_ru">Место издания</Label>
                    <Input id="publication_place_ru" name="publication_place_ru" type="text" value={formData.publication_place_ru} onChange={handleChange} className="rounded-full" placeholder="Например: Баку" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="publisher_ru">Издательство</Label>
                    <Input id="publisher_ru" name="publisher_ru" type="text" value={formData.publisher_ru} onChange={handleChange} className="rounded-full" placeholder="Например: Издательство Qanun" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="translator_ru">Переводчик</Label>
                    <Input id="translator_ru" name="translator_ru" type="text" value={formData.translator_ru} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="scientific_editor_ru">Научный редактор</Label>
                    <Input id="scientific_editor_ru" name="scientific_editor_ru" type="text" value={formData.scientific_editor_ru} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="editor_ru">Редактор</Label>
                    <Input id="editor_ru" name="editor_ru" type="text" value={formData.editor_ru} onChange={handleChange} className="rounded-full" />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="reviewer_ru">Рецензент</Label>
                    <Input id="reviewer_ru" name="reviewer_ru" type="text" value={formData.reviewer_ru} onChange={handleChange} className="rounded-full" />
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
          
          {/* Universal sahələr - Fiziki kitab və Pullu PDF üçün */}
          {needsAdditionalInfo() && (
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="font-medium text-sm text-muted-foreground">
                {language === 'az' ? 'Ümumi məlumatlar (məcburi deyil)' : language === 'en' ? 'General information (optional)' : 'Общая информация (необязательно)'}
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="publication_year">
                    {language === 'az' ? 'Nəşr ili' : language === 'en' ? 'Publication Year' : 'Год издания'}
                  </Label>
                  <Input 
                    id="publication_year" 
                    name="publication_year" 
                    type="number" 
                    min="1000"
                    max="2100"
                    value={formData.publication_year} 
                    onChange={handleChange} 
                    className="rounded-full" 
                    placeholder="2024" 
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="isbn">ISBN</Label>
                  <Input 
                    id="isbn" 
                    name="isbn" 
                    type="text" 
                    value={formData.isbn} 
                    onChange={handleChange} 
                    className="rounded-full" 
                    placeholder="978-3-16-148410-0" 
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="pages">
                    {language === 'az' ? 'Səhifə sayı' : language === 'en' ? 'Pages' : 'Количество страниц'}
                  </Label>
                  <Input 
                    id="pages" 
                    name="pages" 
                    type="number" 
                    min="1"
                    value={formData.pages} 
                    onChange={handleChange} 
                    className="rounded-full" 
                    placeholder="256" 
                  />
                </div>
              </div>
            </div>
          )}
          
          {/* Dynamic Fields based on category */}
          <div className="space-y-4 pt-4 border-t border-border">
            
            {/* Qiymət - Kitab, Pullu PDF, 2-ci əl üçün */}
            {needsPrice() && (
              <div className="space-y-2">
                <Label htmlFor="price">{t('price')} (AZN) *</Label>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.price}
                  onChange={handleChange}
                  required
                  className="rounded-full"
                  placeholder={language === 'az' ? 'Qiymət daxil edin' : 'Enter price'}
                />
              </div>
            )}
            
            {/* Tam PDF - Yalnız Pulsuz PDF üçün */}
            {needsFullPdf() && (
              <div className="space-y-2 p-4 bg-green-50 dark:bg-green-900/20 rounded-xl">
                <Label htmlFor="pdf">
                  {language === 'az' ? '📄 Tam PDF Fayl *' : '📄 Full PDF File *'}
                </Label>
                <Input
                  id="pdf"
                  type="file"
                  accept=".pdf"
                  onChange={(e) => setPdfFile(e.target.files[0])}
                  required
                  className="rounded-full"
                />
                <p className="text-xs text-muted-foreground">
                  {language === 'az' ? 'Pulsuz PDF üçün tam fayl yükləyin. İstifadəçilər pulsuz yükləyə biləcək.' : 'Upload full file for free PDF. Users can download for free.'}
                </p>
              </div>
            )}
            
            {/* Üz şəkli - Hamı üçün */}
            <div className="space-y-2">
              <Label htmlFor="cover">
                {language === 'az' ? '🖼️ Üz Şəkli *' : '🖼️ Cover Image *'}
              </Label>
              <Input
                id="cover"
                type="file"
                accept="image/*"
                onChange={(e) => setCoverImage(e.target.files[0])}
                required
                className="rounded-full"
              />
            </div>
          </div>
          
          <Button
            type="submit"
            className="w-full rounded-full"
            disabled={loading || !formData.category}
          >
            {loading ? (language === 'az' ? 'Yüklənir...' : 'Uploading...') : t('uploadBook')}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default UploadBook;
