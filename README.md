# Eğitim İçerik Platformu

GitHub Pages üzerinde çalışan, MSB Akademi’ye manuel aktarılacak eğitim materyallerini hazırlama çalışma alanı. Kullanıcı ve içerik kayıtları Supabase üzerinde tutulur.

## Kullanıcı akışı
- Herkes e-posta ile kayıt olabilir.
- Yeni hesaplar pending durumunda açılır.
- Yönetici, Üye Onayları ekranından başvuruyu onaylar veya reddeder.
- Onaylanmış üyeler eğitim çalışma alanına erişir.

## Veri yapısı
Üretim çalışması > Modül > Ders. Ders metinleri ve kaynaklar modüllere bağlanır. Platform öğrenciye eğitim sunmaz ve MSB Akademi’de yayın yapmaz.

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

## Modül İçerik ve Video Üretim Merkezi
1. `supabase/module-video-migration.sql` dosyasının tamamını Supabase SQL Editor'da çalıştırın.
2. Siteye onaylı hesabınızla giriş yapın ve **Modül Video ve Dosya Üretimi** bölümünü açın.
3. Eğitim ve modül seçerek kaynak paketini oluşturun. Paket, o modülün ders metinlerini ve kayıtlı kaynaklarını birleştirir.
4. TXT paketini NotebookLM'ye manuel olarak yükleyin; oluşturulan video talimatını kullanarak Studio > Video Overview bölümünden videoyu üretin.
5. Modül Word belgesini veya PDF çıktısını alın. PDF, tarayıcının yazdırma penceresinden kaydedilir; Word çıktısı Word uyumlu `.doc` dosyasıdır, gerçek `.docx` değildir. Tüm eğitim için tek Word/PDF çıktısı da alınabilir. Video bağlantısını platforma kaydedin ve teknik içerikleri yetkili uzmana inceletin.

NotebookLM video üretimi platformdan otomatik tetiklenmez. Yalnızca paylaşılmasına izin verilen, hassas olmayan içerikleri dış servislere aktarın. Bu platformdan MSB Akademi’ye otomatik yükleme veya eğitim yayımlama yapılmaz. Hazırlanan dosyalar indirilir ve yetkili kullanıcı tarafından MSB Akademi’ye manuel yüklenir.

## Herkese açık tanıtım sayfası ve arama motoru görünürlüğü
- Ziyaretçiler ana sayfayı, Nasıl Kullanılır, Özellikler, Hakkında ve SSS bölümlerini hesap açmadan görüntüleyebilir.
- Eğitim üretim çalışma alanı Supabase hesabı gerektirir; yeni hesaplar mevcut güvenlik modeli kapsamında yönetici onayından sonra kullanıma açılır.
- Eğitim kaynakları modül ekranında başlıklarıyla tıklanabilir bağlantı olarak gösterilir.
- `robots.txt`, `sitemap.xml`, canonical URL, Open Graph açıklamaları ve WebApplication yapılandırılmış verisi eklidir.
- Reklam alanları yer tutucudur. Gerçek reklam yayını için reklam ağı hesabı/onayı, yayıncı kimliği ve gerekli gizlilik/çerez bilgilendirmeleri ayrıca tamamlanmalıdır.
- Google'da üst sıra garantisi yoktur. Site yayına alındıktan sonra Google Search Console'da mülk doğrulanmalı ve sitemap gönderilmelidir.

## Ücretsiz tarayıcı seslendirmesi
- Video stüdyosu, cihazda/tarayıcıda kurulu olan sesleri Web Speech API ile kullanır. Harici TTS sağlayıcısı, API anahtarı veya seslendirme başına ödeme gerekmez.
- Kullanılabilir Türkçe sesler cihaz ve tarayıcıya göre değişir. Bazı cihazlarda Türkçe ses bulunmayabilir veya sesler işletim sistemi tarafından indirilmiş olmalıdır.
- Tarayıcı sesli okuması doğrudan MP3 dosyası üretmez. MP3/WAV gibi mevcut bir ses dosyasını ücretsiz olarak yükleyebilir; ardından görsellerle birleştirerek desteklenen tarayıcılarda WebM video oluşturabilirsin.
- Ücretsiz tarayıcı sesleri ve video birleştirme işlemi yerel cihazda çalışır. Supabase veri saklama/kimlik doğrulama ve GitHub Pages hizmetlerinin ücretsiz plan sınırları bulunabilir; bu nedenle platformun hiçbir koşulda limitsiz veya tüm altyapı maliyetlerinden bağımsız olduğu garanti edilmez.
- Harici yapay zekâ hizmetleri (ör. NotebookLM) kendi kullanım koşullarına ve ücretsiz kullanım sınırlarına tabidir; platform bunları otomatik çalıştırmaz.
