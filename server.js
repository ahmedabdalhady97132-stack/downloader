const express = require('express');
const ytdl = require('@distube/ytdl-core');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// واجهة المستخدم (HTML + CSS + JS) مدمجة بالكامل لسهولة الرفع
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>محرك تحميل سريع وآمن</title>
    <style>
        :root { --primary: #ff0043; --bg: #0f0f15; --card: #161622; --text: #ffffff; }
        body { font-family: system-ui, sans-serif; background: var(--bg); color: var(--text); margin: 0; padding: 20px; display: flex; justify-content: center; }
        .box { width: 100%; max-width: 480px; background: var(--card); padding: 25px; border-radius: 16px; box-shadow: 0 8px 24px rgba(0,0,0,0.3); text-align: center; box-sizing: border-box; }
        h2 { color: var(--primary); margin-bottom: 5px; }
        input { width: 100%; padding: 14px; border: 2px solid #26263b; border-radius: 10px; background: #1f1f2e; color: #fff; font-size: 15px; outline: none; box-sizing: border-box; transition: 0.3s; }
        input:focus { border-color: var(--primary); }
        button { width: 100%; padding: 14px; background: var(--primary); color: white; border: none; border-radius: 10px; font-size: 16px; font-weight: bold; cursor: pointer; margin-top: 12px; }
        #loading { display: none; margin: 20px 0; color: #888; }
        #result { margin-top: 25px; display: none; text-align: right; }
        .thumb { width: 100%; border-radius: 10px; margin-bottom: 15px; }
        .title { font-size: 14px; font-weight: bold; margin-bottom: 15px; line-height: 1.4; }
        .btn-dl { display: flex; justify-content: space-between; background: #1f1f2e; padding: 12px; margin-bottom: 8px; border-radius: 8px; text-decoration: none; color: #fff; border: 1px solid #26263b; font-size: 14px; }
        .btn-dl:hover { background: #26263b; }
    </style>
</head>
<body>
<div class="box">
    <h2>مُحرك التنزيل الخاص بك</h2>
    <p style="color:#777; font-size:13px; margin-bottom:20px;">يدعم التحميل المباشر بدون إعلانات مزعجة</p>
    <input type="text" id="url" placeholder="القرابط الفيديو من يوتيوب هنا...">
    <button onclick="fetchVideo()">فحص الرابط</button>
    <div id="loading">جاري معالجة الرابط واستخراج الجودات...</div>
    <div id="result">
        <img id="videoThumb" class="thumb" src="" alt="Thumbnail">
        <div id="videoTitle" class="title"></div>
        <div id="links"></div>
    </div>
</div>
<script>
async function fetchVideo() {
    const url = document.getElementById('url').value.trim();
    if(!url) return alert('ضع الرابط أولاً!');
    document.getElementById('loading').style.display = 'block';
    document.getElementById('result').style.display = 'none';
    try {
        const res = await fetch('/api/info?url=' + encodeURIComponent(url));
        const data = await res.json();
        document.getElementById('loading').style.display = 'none';
        if(!data.success) return alert('خطأ: ' + data.message);
        
        document.getElementById('videoThumb').src = data.thumbnail;
        document.getElementById('videoTitle').innerText = data.title;
        const linksDiv = document.getElementById('links');
        linksDiv.innerHTML = '';
        
        data.formats.forEach(f => {
            const a = document.createElement('a');
            a.className = 'btn-dl';
            a.href = '/api/download?url=' + encodeURIComponent(url) + '&itag=' + f.itag + '&ext=' + f.container;
            a.innerHTML = '<span>📥 تحميل جودة ' + f.quality + ' (' + f.container + ')</span>';
            linksDiv.appendChild(a);
        });
        document.getElementById('result').style.display = 'block';
    } catch(e) {
        document.getElementById('loading').style.display = 'none';
        alert('حدث خطأ في السيرفر!');
    }
}
</script>
</body>
</html>
    `);
});

// إيه بي آي لجلب معلومات الفيديو والجودات المتاحة المدمجة بصوت وفيديو
app.get('/api/info', async (req, res) => {
    try {
        const videoUrl = req.query.url;
        if (!ytdl.validateURL(videoUrl)) {
            return res.status(400).json({ success: false, message: 'رابط غير صالح' });
        }
        const info = await ytdl.getInfo(videoUrl);
        // تصفية الجودات التي تحتوي على فيديو وصوت معاً لعدم حدوث مشاكل تشغيل للمستخدم
        const formats = ytdl.filterFormats(info.formats, 'audioandvideo').map(f => ({
            itag: f.itag,
            quality: f.qualityLabel,
            container: f.container
        }));

        res.json({
            success: true,
            title: info.videoDetails.title,
            thumbnail: info.videoDetails.thumbnails[0].url,
            formats: formats
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// كود التحميل المباشر عبر السيرفر وتخطي الحجب
app.get('/api/download', async (req, res) => {
    try {
        const { url, itag, ext } = req.query;
        res.header('Content-Disposition', `attachment; filename="video.${ext || 'mp4'}"`);
        ytdl(url, { 
            format: itag,
            requestOptions: {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            }
        }).pipe(res);
    } catch (err) {
        res.status(500).send("خطأ أثناء التحميل: " + err.message);
    }
});

app.listen(PORT, () => console.log(`السيرفر يعمل على منفذ ${PORT}`));
