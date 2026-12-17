import { supabase } from '../lib/supabaseClient'

const ADS_BUCKET = 'ad-images'
const PROFILE_BUCKET = 'profile-images'
const BANNERS_BUCKET = 'banners'
const AD_ANALYSIS_BUCKET = 'ad-analysis-files'
const AUCTION_IMAGES_BUCKET = 'auction-images'
const AUCTION_DOCS_BUCKET = 'auction-documents'
const PARTICIPATION_DOCS_BUCKET = 'participation-documents'
const LAB_EQUIPMENT_BUCKET = 'lab-equipment'

function randomFileName(file) {
  const rawExt = (file.name.split('.').pop() || '').toLowerCase()
  // اگر فایل پسوند معتبر نداشت (مثلاً image بدون پسوند در بعضی گوشی‌ها) از روی نوع فایل حدس می‌زنیم
  const fromType = (file.type || '').split('/')[1]
  const ext = /^[a-z0-9]{2,5}$/.test(rawExt) ? rawExt : (fromType || 'jpg').replace('jpeg', 'jpg')
  const rand = Math.random().toString(36).slice(2, 10)
  return `${Date.now()}-${rand}.${ext}`
}

async function uploadToBucket(bucket, file, onProgress) {
  const fileName = randomFileName(file)
  const { data: sessionData } = await supabase.auth.getSession()
  const accessToken = sessionData?.session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY
  const uploadUrl = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/${bucket}/${encodeURIComponent(fileName)}`

  await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', uploadUrl)
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`)
    xhr.setRequestHeader('apikey', import.meta.env.VITE_SUPABASE_ANON_KEY)
    xhr.setRequestHeader('x-upsert', 'false')
    // نام فایل‌ها یکتا هستند؛ کش طولانی باعث می‌شود تصاویر تکراری دوباره دانلود نشوند.
    xhr.setRequestHeader('cache-control', '31536000')
    xhr.setRequestHeader('content-type', file.type || 'application/octet-stream')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onerror = () => reject(new Error('خطا در ارتباط با فضای ذخیره‌سازی'))
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve()
      else reject(new Error(xhr.responseText || `Storage upload failed (${xhr.status})`))
    }
    xhr.send(file)
  })

  const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(fileName)
  return { path: fileName, url: publicUrlData.publicUrl }
}

export async function uploadAdImage(file, onProgress) {
  return uploadToBucket(ADS_BUCKET, file, onProgress)
}

export async function uploadMultipleAdImages(files, onProgress) {
  const list = Array.from(files)
  if (list.length === 0) return []

  // در اینترنت کم‌سرعت، انتظار برای پایان هر فایل پشت‌سرهم زمان کلی را زیاد می‌کند.
  // آپلود هم‌زمان، بدون کاهش کیفیت، زمان انتظار کاربر را برای چند تصویر کم می‌کند.
  const progress = new Array(list.length).fill(0)
  const updateProgress = (index, value) => {
    progress[index] = value
    const total = progress.reduce((sum, current) => sum + current, 0)
    onProgress?.(Math.round(total / list.length))
  }

  return Promise.all(list.map((file, index) =>
    uploadAdImage(file, (fileProgress) => updateProgress(index, fileProgress))
  ))
}

// آپلود عکس پروفایل کاربر — نیازمند باکت storage به نام profile-images
// (در Supabase Dashboard > Storage بسازید، دقیقا مثل ad-images)
export async function uploadProfileImage(file) {
  return uploadToBucket(PROFILE_BUCKET, file)
}

// آپلود عکس بنر هومپیج — فقط ادمین (طبق RLS باکت banners)
export async function uploadBannerImage(file) {
  return uploadToBucket(BANNERS_BUCKET, file)
}

export async function deleteAdImage(path) {
  const { error } = await supabase.storage.from(ADS_BUCKET).remove([path])
  if (error) throw error
  return true
}

// آپلود فایل آنالیز (PDF یا عکس) در مرحله‌ی اول فرم ثبت آگهی
export async function uploadAdAnalysisFile(file, onProgress) {
  return uploadToBucket(AD_ANALYSIS_BUCKET, file, onProgress)
}


// تجهیزات آزمایشگاهی: عکس دستگاه، لوگو، بروشور و کاتالوگ (باکت عمومی؛ نوشتن فقط ادمین)
export async function uploadLabFile(file) {
  return uploadToBucket(LAB_EQUIPMENT_BUCKET, file)
}


// ---------------- مزایده ----------------

// عکس پیش‌نمایش مزایده (عمومی)
export async function uploadAuctionImage(file) {
  return uploadToBucket(AUCTION_IMAGES_BUCKET, file)
}

/**
 * مدارک PDF مزایده -- در باکت خصوصی ذخیره می‌شوند.
 * چون باکت خصوصی است، getPublicUrl لینک قابل استفاده نمی‌دهد؛ اینجا فقط
 * مسیر فایل را برمی‌گردانیم و دانلود بعدا از طریق Edge Function با بررسی
 * بازه‌ی زمانی انجام می‌شود.
 */
export async function uploadAuctionDocument(file) {
  // از همان randomFileName بقیه‌ی سایت استفاده می‌شود.
  // crypto.randomUUID فقط در بافت امن (HTTPS) و مرورگرهای جدید موجود است
  // و در غیر این صورت خطا می‌دهد و آپلود بی‌صدا شکست می‌خورد.
  const path = randomFileName(file)
  const { error } = await supabase.storage.from(AUCTION_DOCS_BUCKET).upload(path, file)
  if (error) throw error
  return { path, url: path, name: file.name }
}

// مدارک هویتی کاربر برای شرکت در مزایده (باکت خصوصی)
export async function uploadParticipationDocument(file) {
  const path = randomFileName(file)
  const { error } = await supabase.storage.from(PARTICIPATION_DOCS_BUCKET).upload(path, file)
  if (error) throw error
  return { path, url: path, name: file.name }
}
