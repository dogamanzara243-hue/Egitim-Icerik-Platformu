import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const allowedVoices = new Set(["alloy", "ash", "ballad", "coral", "echo", "fable", "marin", "cedar", "nova", "onyx", "sage", "shimmer", "verse"]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Yalnızca POST desteklenir." }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Oturum doğrulaması gerekli." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const openaiKey = Deno.env.get("OPENAI_API_KEY");
    if (!supabaseUrl || !anonKey) return json({ error: "Supabase ortam değişkenleri eksik." }, 500);
    if (!openaiKey) return json({ error: "OPENAI_API_KEY Supabase Secrets alanına eklenmemiş." }, 503);

    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return json({ error: "Geçerli kullanıcı oturumu bulunamadı." }, 401);

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("status")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (profileError) return json({ error: "Kullanıcı yetkisi kontrol edilemedi." }, 500);
    if (!profile || profile.status !== "approved") return json({ error: "Bu işlem için onaylı hesap gerekir." }, 403);

    const body = await req.json();
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const voice = typeof body.voice === "string" && allowedVoices.has(body.voice) ? body.voice : "coral";
    const speed = Number(body.speed ?? 1);
    if (!text) return json({ error: "Seslendirilecek metin boş olamaz." }, 400);
    if (text.length > 12000) return json({ error: "Metin 12.000 karakter sınırını aşıyor." }, 400);
    if (!Number.isFinite(speed) || speed < 0.85 || speed > 1.1) return json({ error: "Konuşma hızı geçersiz." }, 400);

    const response = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini-tts",
        voice,
        input: text,
        instructions: "Türkçe konuş. Doğal, anlaşılır ve eğitim anlatımına uygun bir ton kullan. Kısaltmaları ve teknik terimleri açıkça telaffuz et.",
        response_format: "mp3",
        speed,
      }),
    });
    if (!response.ok) {
      const detail = await response.text();
      return json({ error: "Ses sağlayıcısı isteği tamamlayamadı.", detail: detail.slice(0, 1000) }, response.status === 429 ? 429 : 502);
    }

    const audio = await response.arrayBuffer();
    return new Response(audio, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "audio/mpeg",
        "Content-Length": String(audio.byteLength),
        "Content-Disposition": 'attachment; filename="egitim-seslendirme.mp3"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Beklenmeyen sunucu hatası." }, 500);
  }
});

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
