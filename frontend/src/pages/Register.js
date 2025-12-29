import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerUser } from "../firebase/auth";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { toast } from "sonner";
import { useLanguage } from "../contexts/LanguageContext";
import { Eye, EyeOff } from "lucide-react";

const Register = ({ onLogin }) => {
  const { t, language } = useLanguage();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    phone: "", // Only 9 digits after +994
    account_type: "author",
    store_name: ""
  });
  const [showPassword, setShowPassword] = useState(false);
  const [copyrightAgreed, setCopyrightAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Phone validation - only allow 9 digits
    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 9);
      setFormData({ ...formData, phone: digitsOnly });
      return;
    }
    
    setFormData({ ...formData, [name]: value });
  };

  const handleAccountTypeChange = (value) => {
    setFormData({ ...formData, account_type: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!copyrightAgreed) {
      toast.error(t('copyrightRequired'));
      return;
    }
    
    // Phone validation - exactly 9 digits
    if (formData.phone.length !== 9) {
      toast.error(
        language === 'az' ? 'Telefon nömrəsi 9 rəqəm olmalıdır' :
        language === 'en' ? 'Phone number must be 9 digits' :
        'Номер телефона должен содержать 9 цифр'
      );
      return;
    }
    
    if (formData.account_type === "business" && !formData.store_name) {
      toast.error(t('storeNameRequired'));
      return;
    }

    setLoading(true);

    try {
      // Full phone number with +994 prefix
      const fullPhone = `+994${formData.phone}`;
      
      const result = await registerUser(
        formData.email,
        formData.password,
        formData.name,
        formData.account_type,
        formData.store_name,
        fullPhone
      );

      if (result.success) {
        onLogin(result.user);
        toast.success(t('registerSuccess'));
        navigate('/');
      } else {
        toast.error(result.error || t('registerFailed'));
      }
    } catch (error) {
      toast.error(t('registerFailed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6 py-20">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-serif font-semibold mb-2">{t('register')}</h1>
          <p className="text-muted-foreground">{t('createAccount')}</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6 border border-border rounded-2xl p-8 bg-card">
          {/* Account Type */}
          <div className="space-y-3">
            <Label>{t('accountType')}</Label>
            <RadioGroup value={formData.account_type} onValueChange={handleAccountTypeChange}>
              <div className="flex items-center space-x-2 border border-border rounded-lg p-4 cursor-pointer hover:bg-secondary/50">
                <RadioGroupItem value="author" id="author" />
                <Label htmlFor="author" className="cursor-pointer flex-1">
                  <div className="font-semibold">{t('authorAccount')}</div>
                  <div className="text-sm text-muted-foreground">
                    {language === 'az' ? 'Öz kitablarınızı paylaşın' : language === 'en' ? 'Share your own books' : 'Делитесь своими книгами'}
                  </div>
                </Label>
              </div>
              
              <div className="flex items-center space-x-2 border border-border rounded-lg p-4 cursor-pointer hover:bg-secondary/50">
                <RadioGroupItem value="business" id="business" />
                <Label htmlFor="business" className="cursor-pointer flex-1">
                  <div className="font-semibold">{t('businessAccount')}</div>
                  <div className="text-sm text-muted-foreground">
                    {language === 'az' ? 'Mağaza hesabı' : language === 'en' ? 'Store account' : 'Магазин'}
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="name">
              {formData.account_type === "author" ? 
                (language === 'az' ? 'Ad Soyad (Müəllif adı)' : language === 'en' ? 'Full Name (Author name)' : 'Полное имя (Имя автора)') :
                t('name')
              }
            </Label>
            <Input id="name" name="name" type="text" value={formData.name} onChange={handleChange} required className="rounded-full" />
            {formData.account_type === "author" && (
              <p className="text-xs text-muted-foreground">
                {language === 'az' ? 'Bu ad kitablarınızda müəllif adı kimi görünəcək' :
                 language === 'en' ? 'This name will appear as author name on your books' :
                 'Это имя будет отображаться как имя автора'}
              </p>
            )}
          </div>
          
          {formData.account_type === "business" && (
            <div className="space-y-2 bg-accent/10 p-4 rounded-xl">
              <Label htmlFor="store_name">{t('storeName')} *</Label>
              <Input id="store_name" name="store_name" type="text" value={formData.store_name} onChange={handleChange}
                required={formData.account_type === "business"} className="rounded-full"
                placeholder={language === 'az' ? 'Mağazanızın adı' : 'Your store name'} />
            </div>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="email">{t('email')}</Label>
            <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required className="rounded-full" />
          </div>
          
          {/* Phone with +994 prefix */}
          <div className="space-y-2">
            <Label htmlFor="phone">{t('whatsapp')} *</Label>
            <div className="flex">
              <div className="flex items-center px-4 bg-secondary border border-r-0 border-border rounded-l-full text-sm font-medium">
                +994
              </div>
              <Input
                id="phone"
                name="phone"
                type="tel"
                value={formData.phone}
                onChange={handleChange}
                required
                className="rounded-l-none rounded-r-full"
                placeholder="XXXXXXXXX"
                maxLength={9}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {language === 'az' ? '9 rəqəm daxil edin (məs: 501234567)' :
               language === 'en' ? 'Enter 9 digits (e.g: 501234567)' :
               'Введите 9 цифр (например: 501234567)'}
            </p>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">{t('password')}</Label>
            <div className="relative">
              <Input 
                id="password" 
                name="password" 
                type={showPassword ? "text" : "password"}
                value={formData.password} 
                onChange={handleChange} 
                required 
                className="rounded-full pr-10" 
                minLength={6} 
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
          
          {/* Copyright Agreement */}
          <div className="space-y-2">
            <div onClick={() => setCopyrightAgreed(!copyrightAgreed)} className="flex items-start gap-3 cursor-pointer group">
              <div className={`w-5 h-5 mt-0.5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                copyrightAgreed ? 'bg-primary border-primary' : 'border-muted-foreground group-hover:border-primary'
              }`}>
                {copyrightAgreed && (
                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <span className="text-sm text-muted-foreground leading-relaxed select-none">
                {language === 'az' ? 'Platformaya yüklənən kitabların müəllif hüquqlarına görə məsuliyyət istifadəçiyə aiddir.' :
                 language === 'en' ? 'The responsibility for copyright compliance belongs to the user.' :
                 'Ответственность за соблюдение авторских прав несет пользователь.'}
              </span>
            </div>
          </div>
          
          <Button type="submit" className="w-full rounded-full" disabled={loading}>
            {loading ? t('wait') : t('register')}
          </Button>
        </form>
        
        <p className="text-center text-sm text-muted-foreground">
          {t('alreadyHaveAccount')}{' '}
          <Link to="/login" className="text-primary hover:underline font-medium">{t('login')}</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
