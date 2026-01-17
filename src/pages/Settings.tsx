import React, { useState, useEffect } from 'react';
import { Save, Key, Globe, Mail, User, Server, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function Settings() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    accessKeyId: '',
    accessKeySecret: '',
    region: 'ap-southeast-1',
    apiEndpoint: 'dm.ap-southeast-1.aliyuncs.com',
    defaultSenderEmail: '',
    defaultSenderName: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('api_settings')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setFormData({
          accessKeyId: data.access_key_id,
          accessKeySecret: data.access_key_secret,
          region: data.region,
          apiEndpoint: data.api_endpoint,
          defaultSenderEmail: data.default_sender_email,
          defaultSenderName: data.default_sender_name,
        });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const { data: existingSettings } = await supabase
        .from('api_settings')
        .select('id')
        .eq('user_id', user!.id)
        .maybeSingle();

      const settingsData = {
        user_id: user!.id,
        access_key_id: formData.accessKeyId,
        access_key_secret: formData.accessKeySecret,
        region: formData.region,
        api_endpoint: formData.apiEndpoint,
        default_sender_email: formData.defaultSenderEmail,
        default_sender_name: formData.defaultSenderName,
        updated_at: new Date().toISOString(),
      };

      let error;
      if (existingSettings) {
        const result = await supabase
          .from('api_settings')
          .update(settingsData)
          .eq('user_id', user!.id);
        error = result.error;
      } else {
        const result = await supabase.from('api_settings').insert(settingsData);
        error = result.error;
      }

      if (error) throw error;

      setMessage({ type: 'success', text: 'Ayarlar başarıyla kaydedildi!' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Bir hata oluştu.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">API Ayarları</h1>
        <p className="text-slate-600">Alibaba Cloud DirectMail API bağlantı ayarlarını yapılandırın</p>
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
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
              <Key className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">API Kimlik Bilgileri</h2>
              <p className="text-sm text-slate-600">Alibaba Cloud Console'dan alacağınız bilgiler</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              ACCESSKEY ID
            </label>
            <div className="relative">
              <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={formData.accessKeyId}
                onChange={(e) => setFormData({ ...formData, accessKeyId: e.target.value })}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono text-sm"
                placeholder="LTAIst..."
                required
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Alibaba Cloud Console'dan alacağınız AccessKey ID
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              ACCESSKEY SECRET
            </label>
            <div className="relative">
              <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="password"
                value={formData.accessKeySecret}
                onChange={(e) => setFormData({ ...formData, accessKeySecret: e.target.value })}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono text-sm"
                placeholder="AccessKey Secret"
                required
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Alibaba Cloud Console'dan alacağınız AccessKey Secret
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <div className="w-10 h-10 bg-cyan-50 rounded-xl flex items-center justify-center">
              <Globe className="w-5 h-5 text-cyan-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Bölge Ayarları</h2>
              <p className="text-sm text-slate-600">API bölgesi ve endpoint bilgileri</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">REGION</label>
            <div className="relative">
              <Globe className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={formData.region}
                onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="ap-southeast-1"
                required
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Örn: ap-southeast-1, cn-hangzhou, us-west-1
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              API ENDPOİNT
            </label>
            <div className="relative">
              <Server className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={formData.apiEndpoint}
                onChange={(e) => setFormData({ ...formData, apiEndpoint: e.target.value })}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono text-sm"
                placeholder="dm.ap-southeast-1.aliyuncs.com"
                required
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">DirectMail API endpoint URL'i</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
              <Mail className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Varsayılan Gönderici</h2>
              <p className="text-sm text-slate-600">Doğrulanmış gönderici bilgileri</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              VARSAYILAN GÖNDERİCİ EMAİL
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="email"
                value={formData.defaultSenderEmail}
                onChange={(e) =>
                  setFormData({ ...formData, defaultSenderEmail: e.target.value })
                }
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="noreply@yourdomain.com"
                required
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              DirectMail'de doğrulanmış (verified) email adresi
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              VARSAYILAN GÖNDERİCİ İSMİ
            </label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={formData.defaultSenderName}
                onChange={(e) => setFormData({ ...formData, defaultSenderName: e.target.value })}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Şirket İsmi"
                required
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Alıcıların göreceği gönderici ismi
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold rounded-xl hover:from-blue-600 hover:to-cyan-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25 flex items-center justify-center gap-3"
        >
          {saving ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Kaydediliyor...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Ayarları Kaydet
            </>
          )}
        </button>
      </form>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-blue-900 mb-3">Bilgilendirme</h3>
        <ul className="space-y-2 text-sm text-blue-800">
          <li className="flex gap-2">
            <span className="text-blue-500">•</span>
            <span>
              API bilgilerini Alibaba Cloud Console üzerinden Developers bölümünden alabilirsiniz
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-500">•</span>
            <span>
              Gönderici email adresinin DirectMail'de doğrulanmış (verified) olması gerekmektedir
            </span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-500">•</span>
            <span>
              Region ve endpoint bilgileri DirectMail servisinin bulunduğu bölgeye göre değişir
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
