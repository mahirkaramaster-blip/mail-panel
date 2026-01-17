import React, { useState, useRef } from 'react';
import { Upload, Send, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function SendCampaign() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    subject: '',
    senderName: '',
    senderEmail: '',
    htmlContent: '',
    rateLimit: 60,
  });
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.type !== 'text/plain') {
        setMessage({ type: 'error', text: 'Lütfen .txt uzantılı bir dosya seçin.' });
        return;
      }
      setFile(selectedFile);
      setMessage(null);
    }
  };

  const parseEmailFile = async (file: File): Promise<string[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const emails = text
          .split(/[\n,;]/)
          .map((email) => email.trim())
          .filter((email) => {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return email && emailRegex.test(email);
          });
        resolve(emails);
      };
      reader.onerror = () => reject(new Error('Dosya okunamadı'));
      reader.readAsText(file);
    });
  };

  const uploadEmailsInBatches = async (campaignId: string, emails: string[]) => {
    const batchSize = 1000;
    const totalBatches = Math.ceil(emails.length / batchSize);

    for (let i = 0; i < totalBatches; i++) {
      const start = i * batchSize;
      const end = Math.min(start + batchSize, emails.length);
      const batch = emails.slice(start, end);

      const recipients = batch.map((email) => ({
        campaign_id: campaignId,
        email,
        status: 'pending' as const,
      }));

      const { error } = await supabase.from('email_recipients').insert(recipients);

      if (error) {
        throw error;
      }

      setUploadProgress(Math.round(((i + 1) / totalBatches) * 100));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setMessage({ type: 'error', text: 'Lütfen mail listesi dosyası yükleyin.' });
      return;
    }

    setLoading(true);
    setUploading(true);
    setMessage(null);
    setUploadProgress(0);

    try {
      const emails = await parseEmailFile(file);

      if (emails.length === 0) {
        throw new Error('Dosyada geçerli mail adresi bulunamadı.');
      }

      if (emails.length > 500000) {
        throw new Error('Maksimum 500,000 mail adresi yüklenebilir.');
      }

      const { data: campaign, error: campaignError } = await supabase
        .from('campaigns')
        .insert({
          user_id: user!.id,
          name: formData.name,
          subject: formData.subject,
          sender_name: formData.senderName,
          sender_email: formData.senderEmail,
          html_content: formData.htmlContent,
          rate_limit: formData.rateLimit,
          total_recipients: emails.length,
          status: 'draft',
        })
        .select()
        .single();

      if (campaignError) throw campaignError;

      await uploadEmailsInBatches(campaign.id, emails);

      setMessage({
        type: 'success',
        text: `Kampanya başarıyla oluşturuldu! ${emails.length.toLocaleString()} alıcı yüklendi.`,
      });

      setFormData({
        name: '',
        subject: '',
        senderName: '',
        senderEmail: '',
        htmlContent: '',
        rateLimit: 60,
      });
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Bir hata oluştu.' });
    } finally {
      setLoading(false);
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className="max-w-5xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Yeni Kampanya Oluştur</h1>
        <p className="text-slate-600">Mail gönderim kampanyası oluşturun ve başlatın</p>
      </div>

      {message && (
        <div
          className={`mb-6 p-4 rounded-xl flex items-start gap-3 ${
            message.type === 'success'
              ? 'bg-green-50 border border-green-200'
              : 'bg-red-50 border border-red-200'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          )}
          <p className={`text-sm ${message.type === 'success' ? 'text-green-800' : 'text-red-800'}`}>
            {message.text}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Kampanya Adı
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Örn: Ocak Kampanyası"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Mail Konusu
              </label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Mail konusu"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Gönderici Adı
              </label>
              <input
                type="text"
                value={formData.senderName}
                onChange={(e) => setFormData({ ...formData, senderName: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Örn: Şirket Adı"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Gönderici Mail
              </label>
              <input
                type="email"
                value={formData.senderEmail}
                onChange={(e) => setFormData({ ...formData, senderEmail: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="noreply@domain.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              HTML İçerik
            </label>
            <textarea
              value={formData.htmlContent}
              onChange={(e) => setFormData({ ...formData, htmlContent: e.target.value })}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono text-sm"
              rows={8}
              placeholder="<html><body><h1>Merhaba</h1></body></html>"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Gönderim Hızı (mail/dakika)
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range"
                min="10"
                max="300"
                step="10"
                value={formData.rateLimit}
                onChange={(e) => setFormData({ ...formData, rateLimit: parseInt(e.target.value) })}
                className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="w-24 px-4 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-bold rounded-xl text-center">
                {formData.rateLimit}
              </div>
            </div>
            <p className="text-sm text-slate-500 mt-2">
              Dakikada {formData.rateLimit} mail gönderilecek
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <label className="block text-sm font-semibold text-slate-700 mb-4">
            Mail Listesi Yükleme (Maksimum 500,000 adres)
          </label>

          <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:border-blue-500 transition-colors">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt"
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer flex flex-col items-center gap-3"
            >
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center">
                <Upload className="w-8 h-8 text-blue-500" />
              </div>
              <div>
                <p className="text-lg font-semibold text-slate-900">
                  {file ? file.name : 'TXT dosyası seçin veya sürükleyin'}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Her satırda bir mail adresi olmalıdır
                </p>
              </div>
            </label>
          </div>

          {uploading && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm text-slate-600 mb-2">
                <span>Yükleniyor...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold rounded-xl hover:from-blue-600 hover:to-cyan-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25 flex items-center justify-center gap-3"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Kampanya Oluşturuluyor...
            </>
          ) : (
            <>
              <Send className="w-5 h-5" />
              Kampanyayı Oluştur
            </>
          )}
        </button>
      </form>
    </div>
  );
}
