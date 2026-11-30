import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Product } from '../../types';
import { formatBDT } from '../../utils/formatters';
import {
  Video,
  Send,
  Download,
  Copy,
  Check,
  Images,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Play,
  Pause,
} from 'lucide-react';

interface FacebookShowcaseStudioProps {
  products: Product[];
  pageName: string;
  origin: string;
  hasSavedToken: boolean;
  showToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void;
  onCarouselPublished?: () => void;
}

const CANVAS_W = 720;
const CANVAS_H = 840;
const SLIDE_SECONDS = 2.4;
const TRANSITION_FRACTION = 0.22;

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
) {
  const words = text.split(/\s+/);
  let line = '';
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      if (linesDrawn + 1 >= maxLines) {
        const clipped = line.length > 3 ? `${line.slice(0, -1)}…` : line;
        ctx.fillText(clipped, x, y + linesDrawn * lineHeight);
        return;
      }
      ctx.fillText(line, x, y + linesDrawn * lineHeight);
      line = words[i];
      linesDrawn++;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y + linesDrawn * lineHeight);
  }
}

export const FacebookShowcaseStudio: React.FC<FacebookShowcaseStudioProps> = ({
  products,
  pageName,
  origin,
  hasSavedToken,
  showToast,
  onCarouselPublished,
}) => {
  const showcaseProducts = useMemo(
    () => products.filter((p): p is Product => Boolean(p && p.id)).slice(0, 12),
    [products]
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());

  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(true);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<string>('');
  const [isPostingCarousel, setIsPostingCarousel] = useState<boolean>(false);
  const [copiedCaption, setCopiedCaption] = useState<boolean>(false);
  const [studioNotice, setStudioNotice] = useState<{
    ok: boolean;
    message: string;
    permalink?: string;
  } | null>(null);

  const storeHost = useMemo(() => {
    try {
      const host = new URL(origin).hostname.replace(/^www\./i, '');
      return /^ais-(dev|pre)-/i.test(host) ? "IBRAATSCOLLECTION.COM" : host.toUpperCase();
    } catch {
      return "IBRAATSCOLLECTION.COM";
    }
  }, [origin]);

  const multiProductCaption = useMemo(() => {
    const liveUrl = `${origin}/?view=live-catalog`;
    if (showcaseProducts.length === 0) {
      return `✨ ${pageName} — লাইভ প্রোডাক্ট শোকেস!\n🛍️ সব প্রোডাক্ট লাইভ দেখতে ও অর্ডার করতে ভিজিট করুন:\n${liveUrl}`;
    }
    const itemsList = showcaseProducts
      .slice(0, 10)
      .map((p, idx) => {
        const price = Number(p.salePrice || p.regularPrice || 0);
        const link = `${origin}/?product=${encodeURIComponent(p.id)}`;
        return `${idx + 1}. ${p.name} — ৳${price.toLocaleString()}\n   👉 অর্ডার: ${link}`;
      })
      .join('\n');

    return `🔥 ${pageName} — লাইভ প্রোডাক্ট শোকেস (${showcaseProducts.length}টি পণ্য)!\n\nএকটির পর একটি আমাদের সব নতুন কালেকশন দেখুন 👇\n\n${itemsList}\n\n🚚 সারা বাংলাদেশে দ্রুত ক্যাশ অন ডেলিভারি (COD)\n🛍️ সব পণ্য একসাথে লাইভ স্ক্রল করে অর্ডার করুন:\n${liveUrl}`;
  }, [origin, pageName, showcaseProducts]);

  // Preload CORS-safe product images for smooth 30fps canvas rendering & video recording
  const resolveCanvasSafeSrc = (p: Product): string => {
    const raw =
      (Array.isArray(p.images) && p.images[0]) || (p as any).image || '';
    if (!raw) return '/icons/icon-192.svg';
    if (raw.startsWith('data:image/') || raw.startsWith('/')) return raw;
    // Always proxy external URLs through our same-origin endpoint so Canvas captureStream is never tainted
    return `/api/facebook/product-image/${encodeURIComponent(p.id)}.jpg`;
  };

  const ensureProductImagesLoaded = async (list: Product[]) => {
    await Promise.all(
      list.map(
        (p) =>
          new Promise<void>((resolve) => {
            const src = resolveCanvasSafeSrc(p);
            const existing = loadedImagesRef.current.get(p.id);
            if (existing && existing.complete && existing.naturalWidth > 0) {
              resolve();
              return;
            }
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              loadedImagesRef.current.set(p.id, img);
              resolve();
            };
            img.onerror = () => {
              resolve();
            };
            img.src = src;
          })
      )
    );
  };

  useEffect(() => {
    if (showcaseProducts.length > 0) {
      ensureProductImagesLoaded(showcaseProducts);
    }
  }, [showcaseProducts]);

  // Core Canvas Frame Renderer (renders an exact sliding product card frame!)
  const drawSingleProductCard = (
    ctx: CanvasRenderingContext2D,
    prod: Product | undefined,
    idx: number,
    total: number,
    offsetX: number,
    scaleZoom: number
  ) => {
    if (!prod || !prod.id) return;
    const prodName = String(prod.name || 'Product');
    ctx.save();
    ctx.translate(offsetX, 0);

    const cardX = 56;
    const cardY = 128;
    const cardW = CANVAS_W - 112;
    const cardH = 540;

    // White rounded product frame matching Hero showcase
    ctx.shadowColor = 'rgba(17, 24, 39, 0.14)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 34);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.lineWidth = 6;
    ctx.strokeStyle = '#FFFFFF';
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 34);
    ctx.stroke();

    // Clip inner area for photo + bottom overlay
    ctx.save();
    roundRectPath(ctx, cardX + 6, cardY + 6, cardW - 12, cardH - 12, 28);
    ctx.clip();

    const img = loadedImagesRef.current.get(prod.id);
    if (img && img.complete && img.naturalWidth > 0) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const boxW = cardW - 12;
      const boxH = cardH - 12;
      const baseScale = Math.max(boxW / iw, boxH / ih) * scaleZoom;
      const dw = iw * baseScale;
      const dh = ih * baseScale;
      const dx = cardX + 6 + (boxW - dw) / 2;
      const dy = cardY + 6 + (boxH - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      ctx.fillStyle = '#F3F4F6';
      ctx.fillRect(cardX + 6, cardY + 6, cardW - 12, cardH - 12);
      ctx.fillStyle = '#6B7280';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(prod.name.slice(0, 26), CANVAS_W / 2, cardY + cardH / 2);
      ctx.textAlign = 'left';
    }

    // Bottom dark scrim inside photo frame
    const grad = ctx.createLinearGradient(0, cardY + cardH - 210, 0, cardY + cardH);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.68)');
    grad.addColorStop(1, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = grad;
    ctx.fillRect(cardX + 6, cardY + cardH - 210, cardW - 12, 204);

    // Top-left live tag + Discount badge
    const salePrice = Number(prod.salePrice || prod.regularPrice || 0);
    const regPrice = Number(prod.regularPrice || salePrice);
    const discount = regPrice > salePrice ? Math.round(((regPrice - salePrice) / regPrice) * 100) : 0;

    ctx.fillStyle = '#E11D48';
    roundRectPath(ctx, cardX + 24, cardY + 24, 114, 34, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`LIVE ${idx + 1}/${total}`, cardX + 38, cardY + 47);

    if (discount > 0) {
      ctx.fillStyle = '#111827';
      roundRectPath(ctx, cardX + 148, cardY + 24, 78, 34, 10);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`-${discount}%`, cardX + 162, cardY + 47);
    }

    // Product Category
    ctx.fillStyle = '#F9A8D4';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText((prod.category || 'Collection').toUpperCase(), cardX + 28, cardY + cardH - 134);

    // Product Title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px sans-serif';
    drawWrappedText(ctx, prodName, cardX + 28, cardY + cardH - 96, cardW - 64, 34, 2);

    // Bottom Price + Order Now CTA pill
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 32px sans-serif';
    ctx.fillText(`৳${salePrice.toLocaleString()}`, cardX + 28, cardY + cardH - 28);

    if (regPrice > salePrice) {
      const priceWidth = ctx.measureText(`৳${salePrice.toLocaleString()}`).width;
      const regText = `৳${regPrice.toLocaleString()}`;
      ctx.fillStyle = '#D1D5DB';
      ctx.font = '600 20px sans-serif';
      ctx.fillText(regText, cardX + 42 + priceWidth, cardY + cardH - 30);
      const regW = ctx.measureText(regText).width;
      ctx.fillRect(cardX + 42 + priceWidth, cardY + cardH - 37, regW, 2);
    }

    // Order Now Button on bottom-right of card
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, cardX + cardW - 196, cardY + cardH - 68, 166, 46, 14);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = '800 19px sans-serif';
    ctx.fillText('Order now  →', cardX + cardW - 175, cardY + cardH - 38);

    ctx.restore();
    ctx.restore();
  };

  const renderShowcaseFrame = (elapsedSec: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm soft boutique gradient background matching the storefront Hero
    const bgGrad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    bgGrad.addColorStop(0, '#FDF2F8');
    bgGrad.addColorStop(0.65, '#FFF1F2');
    bgGrad.addColorStop(1, '#F8FAFC');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Top Store Branding Header
    ctx.fillStyle = '#111827';
    roundRectPath(ctx, 40, 32, 52, 52, 26);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px sans-serif';
    ctx.fillText((pageName || 'IC').slice(0, 2).toUpperCase(), 50, 66);

    ctx.fillStyle = '#111827';
    ctx.font = '800 25px sans-serif';
    ctx.fillText((pageName || "Ibraat's Collection").slice(0, 28), 108, 56);

    ctx.fillStyle = '#DB2777';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('LIVE PRODUCT SHOWCASE · CASH ON DELIVERY', 108, 80);

    if (showcaseProducts.length === 0) {
      ctx.fillStyle = '#FFFFFF';
      roundRectPath(ctx, 56, 140, CANVAS_W - 112, 520, 32);
      ctx.fill();
      ctx.fillStyle = '#374151';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('অ্যাক্টিভ প্রোডাক্ট যোগ করুন', CANVAS_W / 2, 385);
      ctx.fillStyle = '#6B7280';
      ctx.font = '18px sans-serif';
      ctx.fillText('পণ্য যোগ করলেই এখানে স্লাইডশো চলবে', CANVAS_W / 2, 425);
      ctx.textAlign = 'left';
    } else {
      const total = showcaseProducts.length;
      const safeElapsed = Number.isFinite(elapsedSec) && elapsedSec >= 0 ? elapsedSec : 0;
      const cyclePos = (safeElapsed / SLIDE_SECONDS) % total;
      const curIdx = ((Math.floor(cyclePos) % total) + total) % total;
      const frac = Math.max(0, cyclePos - Math.floor(cyclePos));
      const nextIdx = (curIdx + 1) % total;

      const curProd = showcaseProducts[curIdx];
      const nextProd = showcaseProducts[nextIdx];

      const transitionStart = 1 - TRANSITION_FRACTION;
      if (total > 1 && frac >= transitionStart && curProd && nextProd) {
        const t = (frac - transitionStart) / TRANSITION_FRACTION;
        // Smooth ease-in-out slide transition ("একটা যাচ্ছে, আরেকটা আসছে")
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        drawSingleProductCard(ctx, curProd, curIdx, total, -eased * CANVAS_W, 1 + 0.04 * frac);
        drawSingleProductCard(ctx, nextProd, nextIdx, total, (1 - eased) * CANVAS_W, 1);
      } else if (curProd) {
        drawSingleProductCard(ctx, curProd, curIdx, total, 0, 1 + 0.04 * frac);
      }

      // Slide Progress Dots
      const visibleDots = Math.min(total, 10);
      const dotGap = 14;
      const totalDotsW = visibleDots * dotGap;
      const startDotX = (CANVAS_W - totalDotsW) / 2;
      for (let d = 0; d < visibleDots; d++) {
        const active = d === curIdx % visibleDots;
        ctx.fillStyle = active ? '#111827' : '#D1D5DB';
        roundRectPath(ctx, startDotX + d * dotGap, 692, active ? 18 : 8, 8, 4);
        ctx.fill();
      }
    }

    // Bottom Action Footer Strip
    ctx.fillStyle = '#111827';
    roundRectPath(ctx, 40, 720, CANVAS_W - 80, 86, 22);
    ctx.fill();

    ctx.fillStyle = '#F9A8D4';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('ORDER NOW ONLINE · ALL BANGLADESH COD', 64, 752);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px sans-serif';
    ctx.fillText(storeHost, 64, 784);

    ctx.fillStyle = '#10B981';
    roundRectPath(ctx, CANVAS_W - 220, 740, 156, 46, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 17px sans-serif';
    ctx.fillText('Shop Now →', CANVAS_W - 196, 769);
  };

  // Animate continuous preview loop
  useEffect(() => {
    let rafId = 0;
    let firstTs: number | null = null;

    const tick = (now: number) => {
      if (firstTs === null) firstTs = now;
      const elapsedSec = isPlayingPreview ? Math.max(0, (now - firstTs) / 1000) : 0;
      renderShowcaseFrame(elapsedSec);
      if (isPlayingPreview && !isRecording) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlayingPreview, isRecording, showcaseProducts, pageName, storeHost]);

  const copyCaption = async () => {
    try {
      await navigator.clipboard.writeText(multiProductCaption);
      setCopiedCaption(true);
      showToast('সব প্রোডাক্টের ক্যাপশন ও অর্ডার লিংক কপি হয়েছে!', 'success');
      setTimeout(() => setCopiedCaption(false), 2200);
    } catch {
      showToast('কপি করতে সমস্যা হয়েছে', 'warning');
    }
  };

  // Encode real animated multi-product video from the live canvas
  const recordShowcaseVideo = async (): Promise<{ blob: Blob; mimeType: string }> => {
    const canvas = canvasRef.current;
    if (!canvas) throw new Error('Canvas unavailable');
    await ensureProductImagesLoaded(showcaseProducts);

    const stream = canvas.captureStream(30);
    const preferredTypes = [
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const chosenMime =
      preferredTypes.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)) ||
      'video/webm';

    const recorder = new MediaRecorder(stream, {
      mimeType: chosenMime,
      videoBitsPerSecond: 2_500_000,
    });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    const totalSec = Math.max(4.8, showcaseProducts.length * SLIDE_SECONDS);

    return new Promise((resolve, reject) => {
      recorder.onerror = () => reject(new Error('ভিডিও রেকর্ডিং ব্যর্থ হয়েছে'));
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: chosenMime });
        resolve({ blob, mimeType: chosenMime });
      };

      recorder.start(250);
      let firstRecTs: number | null = null;

      const step = (now: number) => {
        if (firstRecTs === null) firstRecTs = now;
        const elapsed = Math.max(0, (now - firstRecTs) / 1000);
        const pct = Math.min(100, Math.round((elapsed / totalSec) * 100));
        setRecordProgress(`ভিডিও তৈরি হচ্ছে (${pct}%)...`);
        renderShowcaseFrame(elapsed);
        if (elapsed < totalSec) {
          requestAnimationFrame(step);
        } else {
          recorder.stop();
        }
      };
      requestAnimationFrame(step);
    });
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const handleGenerateAndDownloadVideo = async () => {
    if (showcaseProducts.length === 0) {
      showToast('ভিডিও তৈরি করতে আগে অন্তত ১টি প্রোডাক্ট যোগ করুন।', 'warning');
      return;
    }
    setIsRecording(true);
    setStudioNotice(null);
    try {
      const { blob, mimeType } = await recordShowcaseVideo();
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ibraats-live-showcase.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      await navigator.clipboard.writeText(multiProductCaption).catch(() => {});
      setStudioNotice({
        ok: true,
        message: `লাইভ স্লাইডশো ভিডিও (.${ext}) ডাউনলোড হয়েছে এবং অর্ডার লিংকসহ ক্যাপশন কপি হয়েছে! এখন সরাসরি আপনার Facebook পেজে আপলোড করুন।`,
      });
      showToast('ভিডিও ডাউনলোড ও ক্যাপশন কপি হয়েছে!', 'success');
    } catch (err: any) {
      showToast(err.message || 'ভিডিও তৈরি করা যায়নি', 'error');
    } finally {
      setIsRecording(false);
      setRecordProgress('');
    }
  };

  const handlePublishVideoToFacebook = async () => {
    if (showcaseProducts.length === 0) {
      showToast('পোস্ট করতে আগে অন্তত ১টি প্রোডাক্ট যোগ করুন।', 'warning');
      return;
    }
    setIsRecording(true);
    setStudioNotice(null);
    try {
      const { blob, mimeType } = await recordShowcaseVideo();
      setRecordProgress('Facebook পেজে আপলোড হচ্ছে...');
      const base64 = await blobToBase64(blob);

      const res = await fetch('/api/facebook/publish-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoBase64: base64,
          mimeType,
          title: `${pageName} — Live Product Showcase (${showcaseProducts.length} Items)`,
          description: multiProductCaption,
          origin,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStudioNotice({
          ok: true,
          message: data.message,
          permalink: data.permalink,
        });
        showToast(data.message, 'success');
      } else {
        setStudioNotice({
          ok: false,
          message: data.error || 'Facebook পেজে ভিডিও আপলোড করা যায়নি।',
        });
        showToast(data.error || 'ভিডিও আপলোড ব্যর্থ হয়েছে', 'warning');
      }
    } catch (err: any) {
      setStudioNotice({
        ok: false,
        message: err.message || 'ভিডিও আপলোডে সমস্যা হয়েছে',
      });
      showToast(err.message || 'ভিডিও আপলোডে সমস্যা হয়েছে', 'error');
    } finally {
      setIsRecording(false);
      setRecordProgress('');
    }
  };

  const handlePublishCarouselToFacebook = async () => {
    if (showcaseProducts.length === 0) {
      showToast('পোস্ট করতে আগে অন্তত ১টি প্রোডাক্ট যোগ করুন।', 'warning');
      return;
    }
    setIsPostingCarousel(true);
    setStudioNotice(null);
    try {
      const res = await fetch('/api/facebook/publish-carousel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          products: showcaseProducts.slice(0, 10),
          customMessage: multiProductCaption,
          origin,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setStudioNotice({
          ok: true,
          message: data.message,
          permalink: data.permalink,
        });
        showToast(data.message, 'success');
        onCarouselPublished?.();
      } else {
        await navigator.clipboard.writeText(data.caption || multiProductCaption).catch(() => {});
        setStudioNotice({
          ok: false,
          message:
            (data.error || 'ক্যারোসেল অটো-পোস্ট ব্যর্থ হয়েছে।') +
            ' (অর্ডার লিংকসহ ক্যাপশন কপি করা হয়েছে)',
        });
        showToast(data.error || 'ক্যারোসেল পোস্ট ব্যর্থ হয়েছে', 'warning');
      }
    } catch (err: any) {
      showToast(err.message || 'ক্যারোসেল পোস্টে সমস্যা হয়েছে', 'error');
    } finally {
      setIsPostingCarousel(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
            <Video className="w-5 h-5 text-pink-600" />
            <span>Facebook-এ লাইভ স্লাইডশো শোকেস (একটা যাচ্ছে, আরেকটা আসছে)</span>
          </h2>
          <p className="text-xs text-gray-600 font-bengali mt-1">
            আপনার অ্যাপের মতোই Facebook পেজেও যেন সব প্রোডাক্ট একের পর এক স্লাইড হয়ে চলে — এখান থেকে ১ ক্লিকে ভিডিও রিল বা সোয়াইপ ক্যারোসেল তৈরি ও পোস্ট করুন।
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsPlayingPreview(!isPlayingPreview)}
          className="px-3.5 py-2 rounded-xl border border-gray-200 hover:border-black text-xs font-bold text-gray-800 flex items-center gap-1.5 shrink-0 cursor-pointer"
        >
          {isPlayingPreview ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isPlayingPreview ? 'প্রিভিউ থামান' : 'প্রিভিউ চালান'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Live Rotating Canvas Preview */}
        <div className="lg:col-span-5 flex flex-col items-center">
          <div className="relative w-full max-w-[300px] rounded-2xl overflow-hidden border border-gray-200 shadow-md bg-pink-50">
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="w-full h-auto block"
            />
            {isRecording && recordProgress && (
              <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white p-4 text-center space-y-2">
                <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-bold font-bengali">{recordProgress}</p>
              </div>
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-2 text-center font-bengali">
            লাইভ প্রিভিউ: {showcaseProducts.length}টি অ্যাক্টিভ পণ্য একের পর এক স্লাইড হচ্ছে
          </p>
        </div>

        {/* Actions Panel */}
        <div className="lg:col-span-7 space-y-3.5 text-xs">
          <div className="p-4 bg-pink-50/70 border border-pink-200/80 rounded-xl space-y-1.5 font-bengali">
            <p className="font-extrabold text-gray-900 text-sm">
              যেভাবে ঠিক আপনার অ্যাপের মতোই Facebook-এ প্রোডাক্ট চলবে:
            </p>
            <p className="text-gray-700 leading-relaxed">
              Facebook ফিডে বাইরের ওয়েবসাইট সরাসরি চলে না, তাই আপনি এখান থেকে <strong>স্লাইডিং ভিডিও</strong> অথবা <strong>Swipe ক্যারোসেল</strong> আকারে পোস্ট করলে কাস্টমাররা Facebook পেজেই একটার পর একটা প্রোডাক্ট দাম ও Order Now বাটনসহ দেখতে পারবে।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handlePublishVideoToFacebook}
              disabled={isRecording || isPostingCarousel || showcaseProducts.length === 0}
              className="px-4 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-50 text-white font-extrabold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>Facebook পেজে ভিডিও পোস্ট</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateAndDownloadVideo}
              disabled={isRecording || isPostingCarousel || showcaseProducts.length === 0}
              className="px-4 py-3 rounded-xl bg-black hover:bg-gray-800 disabled:opacity-50 text-white font-extrabold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>ভিডিও ডাউনলোড + ক্যাপশন কপি</span>
            </button>

            <button
              type="button"
              onClick={handlePublishCarouselToFacebook}
              disabled={isRecording || isPostingCarousel || showcaseProducts.length === 0}
              className="px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-extrabold flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <Images className="w-4 h-4 shrink-0" />
              <span>
                {isPostingCarousel ? 'ক্যারোসেল পোস্ট হচ্ছে...' : 'সব পণ্য Carousel পোস্ট (Auto)'}
              </span>
            </button>

            <button
              type="button"
              onClick={copyCaption}
              className="px-4 py-3 rounded-xl border border-gray-300 hover:border-black bg-white text-gray-800 font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedCaption ? (
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <Copy className="w-4 h-4 shrink-0" />
              )}
              <span>{copiedCaption ? 'ক্যাপশন কপি হয়েছে' : 'সব পণ্যের ক্যাপশন কপি'}</span>
            </button>
          </div>

          {!hasSavedToken && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 font-bengali">
              টিপস: সরাসরি <strong>Facebook পেজে ভিডিও পোস্ট</strong> বা <strong>Carousel পোস্ট</strong> করতে নিচে Page Token যুক্ত করুন — আর টোকেন না থাকলে <strong>ভিডিও ডাউনলোড</strong> বাটনে ক্লিক করে পাওয়া ভিডিও সরাসরি আপনার পেজে আপলোড করলেই ঠিক একই রকম লাইভ স্লাইডশো দেখাবে!
            </p>
          )}

          {studioNotice && (
            <div
              className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 font-bengali ${
                studioNotice.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2">
                {studioNotice.ok ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <p className="text-xs font-semibold leading-relaxed">{studioNotice.message}</p>
              </div>
              {studioNotice.permalink && (
                <a
                  href={studioNotice.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 font-bold text-[11px] flex items-center gap-1 shrink-0 hover:bg-emerald-100"
                >
                  <span>Facebook দেখুন</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
