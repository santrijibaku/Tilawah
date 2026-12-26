---
name: anime-hand-drawn-art
description: "二次元美術手繪風格。當使用者點名此風格，或想沿用洋傘繪圖影片、月相製圖師、白鶴驛使的日系細線與夕照逆光畫法時使用。支援依人設生成插畫、將上傳角色轉繪成同畫風、換角色或局部修改、製作白底或透明立繪，以及只寫中英文提示詞。Use for hand-drawn anime character illustration with delicate lines, soft fabric folds, golden rim light and violet bounce light."
---

# 二次元美術手繪風格

依使用者的人設與構圖作畫。以纖細線條、平整紋樣和局部冷暖光建立系列感。預設使用繁體中文，跟隨使用者指定的語言。可直接使用本技能內的參考資料，無需重新提供原影片。

## 先決定要交付什麼

- **畫、生成、轉繪**　看過使用者提供的圖片後，整理下述設定並直接使用可用的圖片生成或編輯工具。預設一張單人插畫。若已有待修改的圖，優先以該圖為編輯底圖。只有關鍵資料缺失且無法合理補足時才詢問。
- **換裝、改表情或局部修改**　列清這一輪要改的地方，保留臉型、髮型、瞳色、身材、配件方位及其餘未指定變動的構圖。新動作若需要移動衣褶、手指或投影，一起調整。系列作沿用最近確認的角色圖。
- **只要提示詞、分析或教學**　按要求交付文字。需要中英範本、示例或修正句時，讀取 [提示詞與案例](references/prompts.md)。未要求雙語時只輸出所需語言。沒有生圖工具時，清楚告知限制並給出已填妥的完整提示詞。

## 分開處理人設與畫法

1. 從最新指示和角色圖找出三至七項辨識特徵，例如瀏海分線、耳形、膚色、體態、瞳色、衣領及不對稱配件。分清人物自身與觀者的左右。不要把遮住的細節說成已確認的設定。
2. 確定視線、雙手各自的動作和受力點。若要新角色，從職業或道具選一個小圖案，在衣緣與配件上呼應。既有人設若沒有裝飾要求，保持原有設計。
3. 將人物圖、畫風圖、姿勢圖的用途說清楚。以最新文字指定的修改為先，其他外觀依人物圖。畫風圖只提供線條、色塊、材質與光線。除非人設需要，別把原圖的獸耳、尾巴、異色瞳、洋傘或花紋移到新角色身上。
4. 依下節選圖，先看需要的檔案再交給支援參考圖的工具。送圖時依實際順序說明每張的用途。有角色圖就把它放在第一位，只有一張可用時優先保留角色圖，畫法以文字補足。無法載入內附圖片時使用下方文字規格，不要捏造已看過的內容。

## 選用內附參考

以技能根目錄解析相對路徑。需要更多對照或修正時讀取 [逐幀畫法筆記](references/style-atlas.md)。

| 目的 | 選用圖片 |
| --- | --- |
| 夕照海報 | [完稿](assets/01-final.png) 看亮暗面積與布局，必要時加 [白底光影](assets/02-light.png) 看臉、手與衣料 |
| 改背景、頭像、白底或透明立繪 | 以 [白底光影](assets/02-light.png) 為主，避免帶入海報裝飾 |
| 線稿、比例、平塗或衣褶 | 按需選 [線稿](assets/03-line.png)、[分色](assets/04-flat.png)、[布料](assets/05-folds.png) |
| 示範如何換角色 | [月相製圖師](assets/examples/moon-cartographer.png) 看帽簷弧線，[白鶴驛使](assets/examples/crane-courier.png) 看視線與道具。兩張均為衍生試畫，光影以影片畫格為準 |

## 作畫順序

以下為完整彩稿的預設值。若指定線稿或平塗，完成對應階段就停。使用者指定的比例、體態、構圖、光源及背景優先。

1. **構圖**　使用者未指定時採 9:16 直幅全身，頭頂、鞋尖與主要道具完整入畫，重心稍偏一腳。利用髮束、衣料或已有道具的一道大弧線引向臉，肩旁留空隙。頭像或半身依指定裁切，將視覺重點留在眼神和手勢。
2. **線條**　灰褐細線有輕重，亮側線條可淡出。上睫線較深，下眼線留缺口，鼻嘴用短筆。髮束分成長短弧線，束間有窄縫，瀏海反光在各束交界斷開。保留原本的眼型、臉型及年齡感。
3. **色塊與材質**　保留人設固有色。先分出低彩度大色面，局部飾品提彩。平整小紋樣與大面積素色相間，深布以寬窄不一的柔亮長帶塑形，淺色褶邊用冷淡紫短影。讓手指、眼睛和圖案邊緣比布褶清晰。
4. **光影**　先讓大半張臉和衣服落在灰藍紫暗部，眼中保留亮點。畫面左側只挑髮尖、道具邊或指節幾處加窄金白邊，外側微暈橘光。頰上留一小片斜光，右側衣料輕覆藍紫反光。避免整圈發光。若使用者指定其他光源，依其方向重排亮邊與投影。
5. **背景**　未另指定時用夕照海報。白紙邊、藏藍內框、上靛藍下蜜橙漸層、低對比細金方格、偏左的深色剪影，左上與右下各少量柔焦楓葉。要求白底時只留純白與人物自身光影。要求透明時啟用工具的透明背景選項，檢查背景像素確實透明、主體沒有破洞，髮絲及衣緣無白邊。若工具無法輸出透明圖，要明說限制。指定場景時完全換成該場景。除非要求，畫面不加字、字幕或簽名。

## 出圖後核對

實際看成圖，逐項確認人設、左右方位、手指握法、道具連接、裁切、暗部比例與背景。若有明顯偏差，沿用成圖做針對性修正。交付圖片時簡短說明重要自選設定及仍存在的差異。只有在實際出圖後才描述生成結果。

---
## Catatan pemakaian di proyek Tilawah (santri_langit.id)
- Disalin dari GitHub (lihat LICENSE). Hanya SKILL.md & referensi; gambar contoh besar tidak disalin.
- Dipakai sebagai acuan gaya **cel anime + watercolor tale** untuk seri/kisah BARU, bukan untuk mengganti video yang sudah tayang/terjadwal.
- Wajib ikut `ATURAN-TOKOH.md` (Nabi ﷺ & malaikat hanya cahaya; tanpa berhala/simbol agama lain; perempuan tanpa wajah, sopan).
- Kredit: edit gambar dengan acuan (gpt-image-2.5-sunburst) ±433 kredit/gambar; buat baru ±190. Minta izin pemilik dulu.
- Filter tanpa kredit (setengah jalan): `python3 scripts/gaya_celair.py <masuk> <keluar> [--sprite]`.
- PENTING: saat edit gambar, kirim `model_parameters` rasio tegak 9:16 (cek `creative_get_model_schema` dulu). Uji 26 Des 2026 tanpa itu keluar 16:9 (1280x720). Contoh hasil: `public/latar-ai/uji-celair-kampung-gang.png`.
