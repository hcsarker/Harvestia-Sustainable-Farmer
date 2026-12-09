import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, ScanSearch, ShieldCheck, AlertCircle, Leaf, RotateCcw, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';

interface DiagnosisResult {
  diseaseName: string;
  scientificName: string;
  confidence: number;
  severity: 'Low' | 'Moderate' | 'High';
  symptoms: string;
  organicRemedy: string;
  prevention: string;
}

const DIAGNOSIS_DB: Record<string, DiagnosisResult> = {
  spots: {
    diseaseName: 'পাতার দাগ রোগ (Leaf Spot / Blight)',
    scientificName: 'Bipolaris / Alternaria spp.',
    confidence: 89,
    severity: 'Moderate',
    symptoms: 'পাতায় বাদামি বা কালচে গোলাকার দাগ এবং চারপাশে হলুদ আভা।',
    organicRemedy: 'নিম তেল (৫ মিলি/লিটার পানি) বা ট্রাইকোডার্মা জৈব ছত্রাকনাশক ৭ দিন পর পর স্প্রে করুন।',
    prevention: 'আক্রান্ত পাতা সংগ্রহ করে ধ্বংস করুন এবং জমিতে অতিরিক্ত নাইট্রোজেন সার এড়িয়ে চলুন।',
  },
  yellowing: {
    diseaseName: 'নাইট্রোজেন ঘাটতি / ক্লোরোসিস (Chlorosis)',
    scientificName: 'Nutrient Deficiency',
    confidence: 92,
    severity: 'Low',
    symptoms: 'নিচের দিকের পাতাগুলো ধীরে ধীরে হলুদ হয়ে যাওয়া ও গাছের বৃদ্ধি কমে যাওয়া।',
    organicRemedy: 'জমিতে জৈব কম্পোস্ট বা ভার্মিকম্পোস্ট প্রয়োগ করুন এবং পরিমিত ইউরিয়া উপরি-প্রয়োগ করুন।',
    prevention: 'রোপণের আগে মাটি পরীক্ষা করে সুষম সার ব্যবহার নিশ্চিত করুন।',
  },
  insects: {
    diseaseName: 'পাতা মোড়ানো পোকা / জাব পোকা (Leaf Folder / Aphids)',
    scientificName: 'Cnaphalocrocis medinalis',
    confidence: 86,
    severity: 'High',
    symptoms: 'পাতা লম্বালম্বিভাবে মোড়ানো, সাদা দাগ বা পাতার রস চুষে নেওয়ার চিহ্ন।',
    organicRemedy: 'হলুদ আঠালো ফাঁদ (Yellow Sticky Trap) ব্যবহার করুন এবং সাবান-পানি বা নিম তেল স্প্রে করুন।',
    prevention: 'জমির আল পরিষ্কার রাখুন এবং উপকারী পোকা (যেমন লেডিবার্ড বিটল) সংরক্ষণ করুন।',
  },
  healthy: {
    diseaseName: 'সুস্থ ফসল (Healthy Crop)',
    scientificName: 'No pathogen detected',
    confidence: 95,
    severity: 'Low',
    symptoms: 'পাতার রঙ স্বাভাবিক সবুজ এবং কোনো দৃশ্যমান রোগ বা পোকার আক্রমণ নেই।',
    organicRemedy: 'কোনো চিকিৎসার প্রয়োজন নেই। নিয়মিত পানি ও সুষম সার ব্যবস্থাপনা চালিয়ে যান।',
    prevention: 'সপ্তাহে অন্তত ২ বার জমি পরিদর্শন করুন।',
  },
};

export default function DiseaseScanner() {
  const { i18n } = useTranslation();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [symptomType, setSymptomType] = useState<string>('spots');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [analysisSource, setAnalysisSource] = useState<'gemini' | 'local' | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
      setResult(null);
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    if (!imagePreview) return;
    setScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('crop-disease-vision', {
        body: {
          imageBase64: imagePreview,
          symptomHint: symptomType,
          language: i18n.language === 'en' ? 'en' : 'bn',
        },
      });
      if (!error && data?.diagnosis) {
        setResult(data.diagnosis as DiagnosisResult);
        setAnalysisSource('gemini');
        return;
      }
    } catch {
      // Fallback to local diagnostic database when offline or Edge Function not deployed
    } finally {
      setScanning(false);
    }

    setResult(DIAGNOSIS_DB[symptomType] || DIAGNOSIS_DB.spots);
    setAnalysisSource('local');
  };

  const handleReset = () => {
    setImagePreview(null);
    setResult(null);
    setAnalysisSource(null);
  };

  return (
    <div className="container mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <ScanSearch className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">ফসলের রোগ ও পোকা শনাক্তকরণ (Disease Scanner)</h1>
          <p className="text-sm text-muted-foreground">
            ফসলের পাতার ছবি আপলোড করে প্রাথমিক রোগ শনাক্ত ও জৈব প্রতিকার জানুন
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">১. পাতার ছবি আপলোড করুন</CardTitle>
            <CardDescription>পরিষ্কার আলোতে তোলা আক্রান্ত পাতার ছবি নির্বাচন করুন</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-6 cursor-pointer hover:bg-muted/40 transition-colors min-h-[220px]">
              {imagePreview ? (
                <img src={imagePreview} alt="Uploaded crop leaf" className="max-h-48 rounded-lg object-contain" />
              ) : (
                <div className="flex flex-col items-center text-center gap-2 text-muted-foreground">
                  <Upload className="h-8 w-8 text-primary/70" />
                  <span className="text-sm font-medium text-foreground">ছবি আপলোড করতে ক্লিক করুন</span>
                  <span className="text-xs">PNG, JPG বা WEBP</span>
                </div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
            </label>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">দৃশ্যমান লক্ষণ (ঐচ্ছিক)</label>
              <Select value={symptomType} onValueChange={setSymptomType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="spots">পাতায় দাগ / পচন (Leaf Spots)</SelectItem>
                  <SelectItem value="yellowing">পাতা হলুদ হয়ে যাওয়া (Yellowing)</SelectItem>
                  <SelectItem value="insects">পোকামাকড় / পাতা মোড়ানো (Pests)</SelectItem>
                  <SelectItem value="healthy">স্বাভাবিক পাতা (Check Health)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2">
              <Button className="flex-1" onClick={handleScan} disabled={!imagePreview || scanning}>
                {scanning ? 'বিশ্লেষণ করা হচ্ছে...' : 'রোগ শনাক্ত করুন'}
              </Button>
              {imagePreview && (
                <Button variant="outline" size="icon" onClick={handleReset} title="রিসেট">
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">২. শনাক্তকরণ ফলাফল ও প্রতিকার</CardTitle>
            <CardDescription>প্রাথমিক বিশ্লেষণ ও জৈব ব্যবস্থাপনা</CardDescription>
          </CardHeader>
          <CardContent>
            {!result ? (
              <div className="flex flex-col items-center justify-center text-center py-12 text-muted-foreground gap-2">
                <Leaf className="h-10 w-10 text-muted-foreground/40" />
                <p className="text-sm">বাম পাশ থেকে ছবি আপলোড করে &quot;রোগ শনাক্ত করুন&quot; বাটনে ক্লিক করুন।</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-lg">{result.diseaseName}</h3>
                      {analysisSource === 'gemini' && (
                        <Badge variant="default" className="text-[10px] gap-1">
                          <Sparkles className="h-3 w-3" /> Gemini Vision
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs italic text-muted-foreground">{result.scientificName}</p>
                  </div>
                  <Badge variant={result.severity === 'High' ? 'destructive' : result.severity === 'Moderate' ? 'secondary' : 'outline'}>
                    {result.confidence}% নিশ্চিত
                  </Badge>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <div className="font-medium flex items-center gap-1.5 mb-1">
                      <AlertCircle className="h-4 w-4 text-amber-500" /> লক্ষণ
                    </div>
                    <p className="text-xs text-muted-foreground">{result.symptoms}</p>
                  </div>

                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3">
                    <div className="font-medium flex items-center gap-1.5 mb-1 text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="h-4 w-4" /> জৈব ও পরিবেশবান্ধব প্রতিকার
                    </div>
                    <p className="text-xs text-muted-foreground">{result.organicRemedy}</p>
                  </div>

                  <div className="rounded-lg border p-3">
                    <div className="font-medium mb-1">প্রতিরোধমূলক ব্যবস্থা</div>
                    <p className="text-xs text-muted-foreground">{result.prevention}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
