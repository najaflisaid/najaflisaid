import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Upload, Trash2, Image as ImageIcon, GripVertical } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { toast } from "sonner";
import { useLanguage } from "../../contexts/LanguageContext";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;

const BannersTab = () => {
  const { language } = useLanguage();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [link, setLink] = useState("");
  const [previewImage, setPreviewImage] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      const response = await axios.get(`${BACKEND_URL}/api/banners`);
      setBanners(response.data.banners || []);
    } catch (error) {
      console.error('Bannerlər yüklənə bilmədi');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => setPreviewImage(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!fileInputRef.current?.files[0]) {
      toast.error(language === 'az' ? 'Şəkil seçin' : 'Select an image');
      return;
    }

    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('banner_image', fileInputRef.current.files[0]);
      formData.append('title', title);
      formData.append('link', link);

      await axios.post(`${BACKEND_URL}/api/admin/banners`, formData, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Banner əlavə edildi');
      fetchBanners();
      setPreviewImage(null);
      setTitle("");
      setLink("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      toast.error('Banner əlavə edilə bilmədi');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (bannerId) => {
    if (!window.confirm(language === 'az' ? 'Bu banneri silmək istədiyinizə əminsiniz?' : 'Are you sure?')) {
      return;
    }
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${BACKEND_URL}/api/admin/banners/${bannerId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Banner silindi');
      fetchBanners();
    } catch (error) {
      toast.error('Banner silinə bilmədi');
    }
  };

  if (loading) {
    return <div className="text-center py-8">{language === 'az' ? 'Yüklənir...' : 'Loading...'}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Add New Banner */}
      <div className="border border-border rounded-2xl p-6 bg-card">
        <h3 className="text-lg font-semibold mb-4">
          {language === 'az' ? 'Yeni Banner Əlavə Et' : 'Add New Banner'}
        </h3>
        
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <Label>{language === 'az' ? 'Banner Şəkli' : 'Banner Image'}</Label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="mt-2 border-2 border-dashed border-border rounded-2xl p-6 text-center cursor-pointer hover:border-primary transition-colors"
              >
                {previewImage ? (
                  <img src={previewImage} alt="Preview" className="max-h-32 mx-auto rounded-lg" />
                ) : (
                  <div className="text-muted-foreground">
                    <ImageIcon className="h-10 w-10 mx-auto mb-2" />
                    <p>{language === 'az' ? 'Şəkil seçmək üçün klikləyin' : 'Click to select image'}</p>
                    <p className="text-xs mt-1">Tövsiyə: 1920x500 px</p>
                  </div>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </div>

            <div>
              <Label>{language === 'az' ? 'Başlıq (optional)' : 'Title (optional)'}</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={language === 'az' ? 'Banner başlığı' : 'Banner title'}
                className="mt-1 rounded-full"
              />
            </div>

            <div>
              <Label>{language === 'az' ? 'Link (optional)' : 'Link (optional)'}</Label>
              <Input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                className="mt-1 rounded-full"
              />
            </div>

            <Button 
              onClick={handleUpload} 
              disabled={uploading || !previewImage}
              className="w-full rounded-full"
            >
              <Upload className="h-4 w-4 mr-2" />
              {uploading 
                ? (language === 'az' ? 'Yüklənir...' : 'Uploading...') 
                : (language === 'az' ? 'Banner Əlavə Et' : 'Add Banner')
              }
            </Button>
          </div>

          <div>
            <Label>{language === 'az' ? 'Önizləmə' : 'Preview'}</Label>
            <div className="mt-2 border border-border rounded-2xl overflow-hidden bg-muted">
              {previewImage ? (
                <img src={previewImage} alt="Preview" className="w-full h-48 object-cover" />
              ) : (
                <div className="h-48 flex items-center justify-center text-muted-foreground">
                  {language === 'az' ? 'Şəkil seçilməyib' : 'No image selected'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Existing Banners */}
      <div className="border border-border rounded-2xl p-6 bg-card">
        <h3 className="text-lg font-semibold mb-4">
          {language === 'az' ? 'Mövcud Bannerlər' : 'Existing Banners'} ({banners.length})
        </h3>
        
        {banners.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">
            {language === 'az' ? 'Heç bir banner yoxdur' : 'No banners yet'}
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {banners.map((banner, index) => (
              <div key={banner.id} className="border border-border rounded-xl overflow-hidden group relative">
                <img 
                  src={banner.image_url} 
                  alt={banner.title || `Banner ${index + 1}`}
                  className="w-full h-32 object-cover"
                />
                <div className="p-3">
                  <p className="font-medium truncate">{banner.title || `Banner ${index + 1}`}</p>
                  {banner.link && (
                    <p className="text-xs text-muted-foreground truncate">{banner.link}</p>
                  )}
                </div>
                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => handleDelete(banner.id)}
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity rounded-full h-8 w-8"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                <div className="absolute top-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
                  {index + 1}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BannersTab;
