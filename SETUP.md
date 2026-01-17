# Mail Panel - Kurulum Rehberi

## İlk Kullanıcıyı Oluşturma

Sistemi kullanmaya başlamak için bir kullanıcı hesabı oluşturmanız gerekiyor:

1. Supabase Dashboard'a gidin
2. Authentication > Users bölümüne tıklayın
3. "Add User" butonuna tıklayın
4. Email ve şifre girin
5. "Create User" butonuna basın

**Önemli:** Kullanıcı oluşturduktan sonra, aynı kullanıcı için `users` tablosuna manuel bir kayıt eklemeniz gerekiyor:

SQL Editor'de şu sorguyu çalıştırın:
```sql
INSERT INTO public.users (id, username)
VALUES ('KULLANICI_ID_BURAYA', 'admin');
```

KULLANICI_ID_BURAYA kısmını Authentication > Users'dan kopyaladığınız kullanıcı ID'si ile değiştirin.

## API Ayarları

Sistemi kullanmaya başlamadan önce Ayarlar sayfasından Alibaba Cloud DirectMail API bilgilerinizi girmeniz gerekiyor:

1. Giriş yaptıktan sonra "Ayarlar" sekmesine gidin
2. Tüm API bilgilerini doldurun:
   - AccessKey ID
   - AccessKey Secret
   - Region (örn: ap-southeast-1)
   - API Endpoint (örn: dm.ap-southeast-1.aliyuncs.com)
   - Varsayılan Gönderici Email (doğrulanmış email olmalı)
   - Varsayılan Gönderici İsmi

## Kampanya Başlatma

1. **Gönderim** sekmesinden yeni bir kampanya oluşturun
2. Mail listesini TXT dosyası ile yükleyin (her satırda bir email)
3. **Raporlar** sekmesine gidin
4. Kampanyanın yanındaki "Başlat" butonuna tıklayın
5. Kampanya otomatik olarak arka planda mail göndermeye başlar
6. İstatistikleri gerçek zamanlı olarak takip edebilirsiniz

## Özellikler

- Tek seferde 500,000 mail adresi yükleme
- Arka planda asenkron gönderim
- Gerçek zamanlı istatistikler
- Dakikada gönderim hızını ayarlama (10-300 mail/dk)
- Detaylı CSV raporları indirme
- Kampanya duraklatma/devam ettirme
- Güvenli API entegrasyonu

## Teknik Bilgiler

- Frontend: React + TypeScript + Vite
- Backend: Supabase (PostgreSQL + Edge Functions)
- Stil: Tailwind CSS
- Mail API: Alibaba Cloud DirectMail
