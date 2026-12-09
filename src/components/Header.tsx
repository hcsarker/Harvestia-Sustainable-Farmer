import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Menu, User, Sun, Moon, Contrast, Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { AudioControls } from "./AudioControls";

interface HeaderProps {
  onMenuClick?: () => void;
}

export const Header = ({ onMenuClick }: HeaderProps) => {
  const { user, profile, isGuest, fetchUserProfile } = useAuth();
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();

  const toggleLanguage = () => {
    const next = i18n.language === 'bn' ? 'en' : 'bn';
    i18n.changeLanguage(next);
    localStorage.setItem('harvestia_lang', next);
  };
  const [refreshKey, setRefreshKey] = useState(0);
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'high-contrast'>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = localStorage.getItem('harvestia_theme');
    if (saved === 'dark' || saved === 'high-contrast') return saved;
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'high-contrast');
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else if (themeMode === 'high-contrast') {
      root.classList.add('high-contrast');
    }
    localStorage.setItem('harvestia_theme', themeMode);
  }, [themeMode]);

  const cycleTheme = () => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : prev === 'dark' ? 'high-contrast' : 'light'));
  };


  // Listen for profile updates
  useEffect(() => {
    const handleProfileUpdate = () => {
      if (user) {
        fetchUserProfile(user.id);
        setRefreshKey(prev => prev + 1);
      }
    };

    window.addEventListener('profileUpdated', handleProfileUpdate);
    return () => window.removeEventListener('profileUpdated', handleProfileUpdate);
  }, [user, fetchUserProfile]);

  const handleProfileClick = () => {
    if (isGuest) {
      navigate('/auth');
    } else {
      navigate('/profile');
    }
  };

  const getInitials = () => {
    if (profile?.display_name) {
      return profile.display_name.split(' ').map(n => n[0]).join('').slice(0, 2);
    }
    if (user?.email) {
      return user.email.slice(0, 2).toUpperCase();
    }
    return 'U';
  };

  return (
    <header className="flex items-center justify-between p-4 bg-card border-b border-border">
      <div className="flex items-center space-x-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          className="md:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center space-x-2">
          <span className="text-2xl">🌾</span>
          <h1 className="text-xl font-bold text-primary">Harvestia</h1>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        {/* Translation button removed */}
        <AudioControls />
        <Button
          variant="outline"
          size="sm"
          className="h-9 px-2.5 text-xs font-semibold gap-1"
          onClick={toggleLanguage}
          title="Switch Language (English / বাংলা)"
        >
          <Languages className="h-3.5 w-3.5" />
          <span>{t('common.language')}</span>
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="rounded-full h-9 w-9"
          onClick={cycleTheme}
          title={
            themeMode === 'light'
              ? 'লাইট মোড (ক্লিক করলে ডার্ক)'
              : themeMode === 'dark'
              ? 'ডার্ক মোড (ক্লিক করলে হাই-কনট্রাস্ট)'
              : 'হাই-কনট্রাস্ট মোড (ক্লিক করলে লাইট)'
          }
          aria-label="Toggle theme"
        >
          {themeMode === 'light' ? (
            <Sun className="h-4 w-4 text-amber-500" />
          ) : themeMode === 'dark' ? (
            <Moon className="h-4 w-4" />
          ) : (
            <Contrast className="h-4 w-4 text-primary" />
          )}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="rounded-full p-0 h-9 w-9"
          onClick={handleProfileClick}
        >
          {user && !isGuest ? (
            <Avatar className="h-8 w-8" key={refreshKey}>
              <AvatarImage src={profile?.avatar_url || undefined} />
              <AvatarFallback className="text-xs">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
          ) : (
            <User className="h-5 w-5" />
          )}
        </Button>
      </div>
    </header>
  );
};