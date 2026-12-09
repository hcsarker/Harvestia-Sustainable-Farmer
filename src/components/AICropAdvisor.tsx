import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Droplets, CloudRain, Thermometer, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useLocalWeather } from '@/hooks/useLocalWeather';
import { useTranslation } from 'react-i18next';

interface AdviceItem {
  id: string;
  category: 'irrigation' | 'fertilizer' | 'weather' | 'pest';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
}

const CROPS = [
  { value: 'rice', label: 'ধান (Rice)' },
  { value: 'wheat', label: 'গম (Wheat)' },
  { value: 'maize', label: 'ভুট্টা (Maize)' },
  { value: 'potato', label: 'আলু (Potato)' },
  { value: 'vegetables', label: 'শাকসবজি (Vegetables)' },
];

export const AICropAdvisor: React.FC = () => {
  const { t } = useTranslation();
  const { weather, loading, refresh } = useLocalWeather();
  const [selectedCrop, setSelectedCrop] = useState<string>('rice');
  const [soilMoisture, setSoilMoisture] = useState<number>(42);

  const adviceList = useMemo<AdviceItem[]>(() => {
    const items: AdviceItem[] = [];
    const temp = weather?.temperature ?? 29;
    const humidity = weather?.humidity ?? 72;
    const precip = weather?.precipitation ?? 0;

    // Irrigation advice
    if (precip > 5) {
      items.push({
        id: 'irr-rain',
        category: 'irrigation',
        priority: 'high',
        title: 'আজ সেচ দেওয়ার প্রয়োজন নেই',
        description: `আগামী ২৪ ঘণ্টায় বৃষ্টির সম্ভাবনা (${precip.toFixed(1)} mm) রয়েছে। জমিতে অতিরিক্ত পানি জমলে নিষ্কাশনের ব্যবস্থা রাখুন।`,
      });
    } else if (soilMoisture < 30) {
      items.push({
        id: 'irr-low',
        category: 'irrigation',
        priority: 'high',
        title: 'হালকা সেচ দেওয়ার পরামর্শ',
        description: `মাটির আর্দ্রতা কম (${soilMoisture}%)। ${selectedCrop === 'rice' ? 'ধানের জমিতে ২-৩ সেমি পানি ধরে রাখুন।' : 'সকাল বা বিকেলে হালকা সেচ দিন।'}`,
      });
    } else {
      items.push({
        id: 'irr-ok',
        category: 'irrigation',
        priority: 'low',
        title: 'মাটির আর্দ্রতা স্বাভাবিক আছে',
        description: `বর্তমান আর্দ্রতা ${soilMoisture}%। নিয়মিত পর্যবেক্ষণ করুন, আপাতত অতিরিক্ত সেচের প্রয়োজন নেই।`,
      });
    }

    // Weather / Temperature advice
    if (temp >= 34) {
      items.push({
        id: 'temp-high',
        category: 'weather',
        priority: 'high',
        title: 'তাপপ্রবাহ সতর্কতা',
        description: `তাপমাত্রা ${temp.toFixed(1)}°C। দুপুরের রোদে সার বা কীটনাশক স্প্রে করা থেকে বিরত থাকুন; মালচিং ব্যবহার করুন।`,
      });
    } else if (temp <= 15) {
      items.push({
        id: 'temp-low',
        category: 'weather',
        priority: 'medium',
        title: 'শীতল আবহাওয়া সতর্কতা',
        description: `তাপমাত্রা ${temp.toFixed(1)}°C। চারাগাছ ও আলু ফসলে ছত্রাকজনিত রোগের ঝুঁকি বাড়তে পারে।`,
      });
    }

    // Pest & Humidity advice
    if (humidity >= 80) {
      items.push({
        id: 'pest-hum',
        category: 'pest',
        priority: 'medium',
        title: 'উচ্চ আর্দ্রতা: রোগবালাইয়ের ঝুঁকি',
        description: `বাতাসে আর্দ্রতা ${humidity}%। পাতায় দাগ বা ছত্রাকের আক্রমণ হচ্ছে কি না তা নিয়মিত পরীক্ষা করুন।`,
      });
    }

    // Fertilizer timing
    items.push({
      id: 'fert-tip',
      category: 'fertilizer',
      priority: 'low',
      title: 'সুষম সার ব্যবস্থাপনা',
      description: precip > 5
        ? 'বৃষ্টির আগে বা ভারী বৃষ্টির সময় ইউরিয়া সার প্রয়োগ করবেন না, এতে সার ধুয়ে যেতে পারে।'
        : 'মাটির আর্দ্রতা অনুকূলে থাকলে প্রয়োজন অনুযায়ী জৈব বা সুষম সার প্রয়োগ করতে পারেন।',
    });

    return items;
  }, [weather, selectedCrop, soilMoisture]);

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 via-background to-background">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg">{t('advisor.title')}</CardTitle>
              <CardDescription>{t('advisor.subtitle')}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Select value={selectedCrop} onValueChange={setSelectedCrop}>
              <SelectTrigger className="w-[160px] h-9">
                <SelectValue placeholder="ফসল নির্বাচন করুন" />
              </SelectTrigger>
              <SelectContent>
                {CROPS.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="icon" onClick={refresh} disabled={loading} title="রিফ্রেশ করুন">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Live Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div className="flex items-center gap-2 rounded-md border bg-card p-2.5">
            <Thermometer className="h-4 w-4 text-orange-500" />
            <div>
              <div className="text-xs text-muted-foreground">{t('advisor.temp')}</div>
              <div className="font-semibold">{weather ? `${weather.temperature.toFixed(1)}°C` : '29.0°C'}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-md border bg-card p-2.5">
            <CloudRain className="h-4 w-4 text-blue-500" />
            <div>
              <div className="text-xs text-muted-foreground">{t('advisor.rain')}</div>
              <div className="font-semibold">{weather ? `${weather.precipitation.toFixed(1)} mm` : '0.0 mm'}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-md border bg-card p-2.5">
            <Droplets className="h-4 w-4 text-cyan-500" />
            <div>
              <div className="text-xs text-muted-foreground">{t('advisor.humidity')}</div>
              <div className="font-semibold">{weather ? `${weather.humidity}%` : '72%'}</div>
            </div>
          </div>
          <div className="flex flex-col justify-center rounded-md border bg-card p-2.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{t('advisor.soilMoisture')}</span>
              <span className="font-semibold text-foreground">{soilMoisture}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={80}
              value={soilMoisture}
              onChange={(e) => setSoilMoisture(Number(e.target.value))}
              className="mt-1 w-full accent-primary h-1.5 cursor-pointer"
              aria-label="মাটির আর্দ্রতা"
            />
          </div>
        </div>

        {/* Advice Cards */}
        <div className="grid gap-3 md:grid-cols-2">
          {adviceList.map((item) => (
            <div key={item.id} className="rounded-lg border bg-card p-3.5 shadow-sm flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-medium text-sm">
                  {item.priority === 'high' ? (
                    <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  )}
                  <span>{item.title}</span>
                </div>
                <Badge variant={item.priority === 'high' ? 'destructive' : item.priority === 'medium' ? 'secondary' : 'outline'} className="text-[10px]">
                  {item.priority === 'high' ? 'জরুরি' : item.priority === 'medium' ? 'সতর্কতা' : 'পরামর্শ'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default AICropAdvisor;
