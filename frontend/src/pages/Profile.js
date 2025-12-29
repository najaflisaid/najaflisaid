import { useState } from "react";
import { updateUserProfile } from "../firebase/auth";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import { useLanguage } from "../contexts/LanguageContext";

const Profile = ({ user, onUserUpdate }) => {
  const { language } = useLanguage();
  const [formData, setFormData] = useState({
    name: user?.name || "",
    whatsapp: user?.whatsapp || "",
    store_name: user?.store_name || ""
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      const result = await updateUserProfile(user.id, formData);
      if (result.success) {
        onUserUpdate({ ...user, ...formData });
        toast.success(language === 'az' ? 'Profil yeniləndi' : 'Profile updated');
      } else {
        toast.error(language === 'az' ? 'Profil yenilənə bilmədi' : 'Failed to update profile');
      }
    } catch (error) {
      toast.error(language === 'az' ? 'Xəta baş verdi' : 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen px-6 md:px-12 lg:px-24 py-12">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-serif font-semibold mb-8">
          {language === 'az' ? 'Profil' : language === 'en' ? 'Profile' : 'Профиль'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6 border border-border rounded-2xl p-8 bg-card">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              value={user?.email || ""}
              disabled
              className="rounded-full bg-muted"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">
              {language === 'az' ? 'Ad' : language === 'en' ? 'Name' : 'Имя'}
            </Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="rounded-full"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="whatsapp">WhatsApp</Label>
            <Input
              id="whatsapp"
              name="whatsapp"
              value={formData.whatsapp}
              onChange={handleChange}
              placeholder="+994XXXXXXXXX"
              className="rounded-full"
            />
          </div>

          {user?.account_type === "business" && (
            <div className="space-y-2">
              <Label htmlFor="store_name">
                {language === 'az' ? 'Mağaza Adı' : language === 'en' ? 'Store Name' : 'Название магазина'}
              </Label>
              <Input
                id="store_name"
                name="store_name"
                value={formData.store_name}
                onChange={handleChange}
                className="rounded-full"
              />
            </div>
          )}

          <div className="pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground mb-2">
              {language === 'az' ? 'Hesab növü' : language === 'en' ? 'Account type' : 'Тип аккаунта'}:
              <span className="font-medium ml-2">
                {user?.account_type === "business" 
                  ? (language === 'az' ? 'Biznes' : 'Business')
                  : (language === 'az' ? 'Müəllif' : 'Author')}
              </span>
            </p>
            {user?.role === "admin" && (
              <p className="text-sm text-green-600 font-medium">
                {language === 'az' ? 'Admin hesabı' : 'Admin account'}
              </p>
            )}
          </div>

          <Button type="submit" className="rounded-full" disabled={saving}>
            {saving 
              ? (language === 'az' ? 'Saxlanılır...' : 'Saving...')
              : (language === 'az' ? 'Yadda Saxla' : 'Save Changes')}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
