-- Mail Panel - İlk Kullanıcıyı Oluşturma Script'i
-- Bu script'i Supabase SQL Editor'de çalıştırın

-- Önce Supabase Dashboard'dan Authentication > Users bölümünden
-- bir kullanıcı oluşturun ve ID'sini aşağıya yapıştırın

-- KULLANICI_ID_BURAYA kısmını kendi kullanıcı ID'niz ile değiştirin
-- Örnek: '550e8400-e29b-41d4-a716-446655440000'

INSERT INTO public.users (id, username, created_at)
VALUES (
  'KULLANICI_ID_BURAYA', -- Buraya Authentication'dan aldığınız kullanıcı ID'sini yapıştırın
  'admin',                -- İstediğiniz kullanıcı adı
  now()
)
ON CONFLICT (id) DO NOTHING;

-- Script başarıyla çalıştıysa, artık sisteme giriş yapabilirsiniz!
