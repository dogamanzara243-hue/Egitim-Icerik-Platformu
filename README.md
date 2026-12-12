# Eğitim İçerik Platformu

GitHub Pages üzerinde çalışan eğitim içerik üretim ve yönetim platformu. Kullanıcı ve içerik kayıtları Supabase üzerinde tutulur.

## Kullanıcı akışı
- Herkes e-posta ile kayıt olabilir.
- Yeni hesaplar pending durumunda açılır.
- Yönetici, Üye Onayları ekranından başvuruyu onaylar veya reddeder.
- Onaylanmış üyeler eğitim çalışma alanına erişir.

## Veri yapısı
Kurs > Modül > Ders. Kaynaklar, sınav soruları, duyurular ve yapay zekâ içerik paketleri ilgili kurs/modül/ders kayıtlarına bağlanır.

## Supabase kurulumu
1. Supabase projesi oluşturun.
2. supabase/schema.sql dosyasının tamamını Supabase SQL Editor'da çalıştırın.
3. Authentication URL Configuration bölümüne GitHub Pages adresini Site URL ve Redirect URL olarak ekleyin.
4. Supabase proje URL'si ve public publishable key `js/config.js` içine yerleştirilmiştir; site açıldığında bağlantı otomatik başlatılır. İsterseniz giriş ekranından değiştirilebilir.
5. İlk kullanıcıyla kaydolun; profiles tablosundan UUID'nizi alın.
6. SQL Editor'da şu sorguyu kendi UUID'nizle çalıştırın: update public.profiles set role='admin', status='approved', approved_at=now() where id='AUTH-USER-UUID';
7. Giriş ekranında oturumu yenileyin.

## Güvenlik
- Tarayıcıya yalnızca Supabase anon/publishable key girilir.
- service_role anahtarını HTML, JavaScript veya GitHub'a eklemeyin.
- RLS politikaları onaylanmamış hesapların eğitim verilerine erişimini engeller.
- İlk yönetici ataması Supabase SQL Editor üzerinden yapılır.

## Bu sürüm
Mevcut içerik üretim ekranları korunmuştur. Üyelik/onay kapısı ve kurs-modül Supabase bağlantısı eklenmiştir. Ders, kaynak, sınav, duyuru, AI paketleri ve dışa aktarma ekranlarının ilişkisel CRUD bağlantıları sonraki aşamalarda tamamlanacaktır.