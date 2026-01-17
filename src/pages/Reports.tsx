import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  Download,
  Activity,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Gauge,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { startCampaign } from '../services/emailService';

interface Campaign {
  id: string;
  name: string;
  subject: string;
  status: 'draft' | 'active' | 'paused' | 'completed';
  total_recipients: number;
  sent_count: number;
  failed_count: number;
  rate_limit: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export default function Reports() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingCampaign, setUpdatingCampaign] = useState<string | null>(null);

  useEffect(() => {
    loadCampaigns();

    const channel = supabase
      .channel('campaigns-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'campaigns',
          filter: `user_id=eq.${user?.id}`,
        },
        () => {
          loadCampaigns();
        }
      )
      .subscribe();

    const interval = setInterval(() => {
      loadCampaigns();
    }, 5000);

    return () => {
      channel.unsubscribe();
      clearInterval(interval);
    };
  }, [user]);

  const loadCampaigns = async () => {
    try {
      const { data, error } = await supabase
        .from('campaigns')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCampaigns(data || []);
    } catch (error) {
      console.error('Error loading campaigns:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateCampaignStatus = async (campaignId: string, newStatus: 'active' | 'paused') => {
    setUpdatingCampaign(campaignId);
    try {
      const updateData: any = { status: newStatus };
      if (newStatus === 'active') {
        updateData.started_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('campaigns')
        .update(updateData)
        .eq('id', campaignId);

      if (error) throw error;

      if (newStatus === 'active') {
        await startCampaign(campaignId);
      }

      await loadCampaigns();
    } catch (error) {
      console.error('Error updating campaign:', error);
    } finally {
      setUpdatingCampaign(null);
    }
  };

  const updateRateLimit = async (campaignId: string, newLimit: number) => {
    try {
      const { error } = await supabase
        .from('campaigns')
        .update({ rate_limit: newLimit })
        .eq('id', campaignId);

      if (error) throw error;
      await loadCampaigns();
    } catch (error) {
      console.error('Error updating rate limit:', error);
    }
  };

  const downloadReport = async (campaign: Campaign) => {
    try {
      const { data: logs, error } = await supabase
        .from('email_logs')
        .select('*')
        .eq('campaign_id', campaign.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const csvContent = [
        ['Tarih', 'Alıcı', 'Durum', 'Hata Mesajı'].join(','),
        ...(logs || []).map((log) =>
          [
            new Date(log.created_at).toLocaleString('tr-TR'),
            log.recipient_email,
            log.status === 'sent' ? 'Gönderildi' : 'Başarısız',
            log.api_response?.error || '',
          ].join(',')
        ),
      ].join('\n');

      const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${campaign.name}-rapor-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading report:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'paused':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'completed':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active':
        return 'Aktif';
      case 'paused':
        return 'Duraklatıldı';
      case 'completed':
        return 'Tamamlandı';
      default:
        return 'Taslak';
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
    <div className="max-w-7xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Kampanya Raporları</h1>
        <p className="text-slate-600">Tüm kampanyalarınızın detaylı istatistiklerini görüntüleyin</p>
      </div>

      {campaigns.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-12 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Activity className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Henüz kampanya yok</h3>
          <p className="text-slate-600">İlk kampanyanızı oluşturmak için Gönderim sayfasına gidin</p>
        </div>
      ) : (
        <div className="space-y-6">
          {campaigns.map((campaign) => {
            const successRate = campaign.total_recipients > 0
              ? ((campaign.sent_count / campaign.total_recipients) * 100).toFixed(1)
              : '0';
            const failureRate = campaign.total_recipients > 0
              ? ((campaign.failed_count / campaign.total_recipients) * 100).toFixed(1)
              : '0';

            return (
              <div
                key={campaign.id}
                className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden"
              >
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-bold text-slate-900">{campaign.name}</h3>
                        <span
                          className={`px-3 py-1 text-xs font-semibold rounded-full border ${getStatusColor(
                            campaign.status
                          )}`}
                        >
                          {getStatusText(campaign.status)}
                        </span>
                      </div>
                      <p className="text-slate-600 mb-1">Konu: {campaign.subject}</p>
                      <p className="text-sm text-slate-500">
                        Oluşturulma: {new Date(campaign.created_at).toLocaleString('tr-TR')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {campaign.status === 'draft' && (
                        <button
                          onClick={() => updateCampaignStatus(campaign.id, 'active')}
                          disabled={updatingCampaign === campaign.id}
                          className="px-4 py-2 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-all flex items-center gap-2 font-medium disabled:opacity-50"
                        >
                          <Play className="w-4 h-4" />
                          Başlat
                        </button>
                      )}

                      {campaign.status === 'active' && (
                        <button
                          onClick={() => updateCampaignStatus(campaign.id, 'paused')}
                          disabled={updatingCampaign === campaign.id}
                          className="px-4 py-2 bg-yellow-500 text-white rounded-xl hover:bg-yellow-600 transition-all flex items-center gap-2 font-medium disabled:opacity-50"
                        >
                          <Pause className="w-4 h-4" />
                          Duraklat
                        </button>
                      )}

                      {campaign.status === 'paused' && (
                        <button
                          onClick={() => updateCampaignStatus(campaign.id, 'active')}
                          disabled={updatingCampaign === campaign.id}
                          className="px-4 py-2 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-all flex items-center gap-2 font-medium disabled:opacity-50"
                        >
                          <Play className="w-4 h-4" />
                          Devam Et
                        </button>
                      )}

                      <button
                        onClick={() => downloadReport(campaign)}
                        className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-all flex items-center gap-2 font-medium"
                      >
                        <Download className="w-4 h-4" />
                        Rapor İndir
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                    <div className="bg-slate-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Activity className="w-4 h-4 text-slate-500" />
                        <span className="text-xs text-slate-600 font-medium">Toplam</span>
                      </div>
                      <p className="text-2xl font-bold text-slate-900">
                        {campaign.total_recipients.toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-green-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-xs text-green-600 font-medium">Gönderildi</span>
                      </div>
                      <p className="text-2xl font-bold text-green-700">
                        {campaign.sent_count.toLocaleString()}
                      </p>
                      <p className="text-xs text-green-600 mt-1">%{successRate}</p>
                    </div>

                    <div className="bg-red-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <AlertCircle className="w-4 h-4 text-red-600" />
                        <span className="text-xs text-red-600 font-medium">Başarısız</span>
                      </div>
                      <p className="text-2xl font-bold text-red-700">
                        {campaign.failed_count.toLocaleString()}
                      </p>
                      <p className="text-xs text-red-600 mt-1">%{failureRate}</p>
                    </div>

                    <div className="bg-blue-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <Clock className="w-4 h-4 text-blue-600" />
                        <span className="text-xs text-blue-600 font-medium">Bekliyor</span>
                      </div>
                      <p className="text-2xl font-bold text-blue-700">
                        {(
                          campaign.total_recipients -
                          campaign.sent_count -
                          campaign.failed_count
                        ).toLocaleString()}
                      </p>
                    </div>

                    <div className="bg-cyan-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="w-4 h-4 text-cyan-600" />
                        <span className="text-xs text-cyan-600 font-medium">İlerleme</span>
                      </div>
                      <p className="text-2xl font-bold text-cyan-700">
                        %
                        {campaign.total_recipients > 0
                          ? (
                              ((campaign.sent_count + campaign.failed_count) /
                                campaign.total_recipients) *
                              100
                            ).toFixed(0)
                          : '0'}
                      </p>
                    </div>
                  </div>

                  {campaign.status === 'active' && (
                    <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-xl p-4 border border-blue-100">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                            <Gauge className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">Gönderim Hızı</p>
                            <p className="text-xs text-slate-600">Dakikada mail sayısı</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="number"
                            min="10"
                            max="300"
                            step="10"
                            value={campaign.rate_limit}
                            onChange={(e) =>
                              updateRateLimit(campaign.id, parseInt(e.target.value) || 60)
                            }
                            className="w-24 px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-900 font-semibold text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm font-medium text-slate-700">mail/dk</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {campaign.total_recipients > 0 && (
                    <div className="mt-4">
                      <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
                        <div className="h-full flex">
                          <div
                            className="bg-gradient-to-r from-green-500 to-green-600"
                            style={{
                              width: `${(campaign.sent_count / campaign.total_recipients) * 100}%`,
                            }}
                          ></div>
                          <div
                            className="bg-gradient-to-r from-red-500 to-red-600"
                            style={{
                              width: `${(campaign.failed_count / campaign.total_recipients) * 100}%`,
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
