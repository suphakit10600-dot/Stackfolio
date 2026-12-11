# Stackfolio

เว็บ Developer Portfolio พร้อม Admin Dashboard สำหรับจัดการเนื้อหาโดยไม่ต้องแก้โค้ด

- **Public site** (EN/TH, โหมดมืด/สว่าง): Home, About, Projects (ค้นหา/กรองตาม technology), Project detail (แกลเลอรี + lightbox, tech stack แยกตามหมวด), Experience timeline, Certifications, Testimonials, Contact form, ดาวน์โหลด CV
- **Admin**: Login, Dashboard, Projects (CRUD, publish/unpublish, featured, รูปปก + แกลเลอรี), Skills (หมวด + เทคโนโลยี), Experience, Certs & reviews, Messages (กล่องข้อความ), Settings
- **Stack**: Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, shadcn/ui, Framer Motion, Supabase (PostgreSQL + Auth + Storage), React Hook Form + Zod, Tiptap

ดูรายการสิ่งที่ทำไปแล้ว และว่าไฟล์ไหนทำอะไร ได้ที่ [หัวข้อ 8](#8-สิ่งที่ทำไปแล้ว-และไฟล์ที่เกี่ยวข้อง)

---

## 1. เริ่มต้นใช้งาน (Local)

### 1.1 ติดตั้ง

```bash
npm install
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
```

> บน Windows ถ้า PowerShell บล็อก `npm` (ExecutionPolicy) ให้ใช้ `npm.cmd` หรือรัน
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

### 1.2 สร้างโปรเจกต์ Supabase

1. สร้างโปรเจกต์ที่ <https://supabase.com/dashboard>
2. **Project Settings → API** คัดลอก
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `Publishable key` (หรือ legacy `anon` key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
3. ใส่ค่าใน `.env.local` พร้อม `NEXT_PUBLIC_SITE_URL=http://localhost:3000`

> **ไม่ต้องใช้ `service_role` / secret key เลย** แอปทำงานด้วย publishable key + session ของแอดมิน + Row Level Security
> ห้ามใส่ secret key ในตัวแปรที่ขึ้นต้นด้วย `NEXT_PUBLIC_`

### 1.3 รัน SQL migrations

ใน Supabase Dashboard → **SQL Editor** รันไฟล์ใน `supabase/migrations/` ตามลำดับ:

| ไฟล์ | หน้าที่ |
|---|---|
| `20260101000001_schema.sql` | ตาราง, index, trigger `updated_at` |
| `20260101000002_auth.sql` | บังคับ single admin + สร้าง profile อัตโนมัติ |
| `20260101000003_rls.sql` | Row Level Security ทุกตาราง |
| `20260101000004_storage.sql` | bucket `project-images` + policies |
| `20260101000005_functions.sql` | `set_project_technologies` (บันทึก technologies แบบ transaction) |
| `20260102000006_i18n_skills_experience.sql` | หมวดทักษะ, ตาราง experience, คอลัมน์ภาษาไทย, `stage` ของโปรเจกต์ |
| `20260103000007_resume_contact_credentials.sql` | ลิงก์ CV, bucket `documents`, ข้อความติดต่อ (จำกัดอัตรา), certifications, testimonials |
| `20260104000008_languages_category.sql` | หมวด "Languages" สำหรับแยกภาษาโปรแกรมในหน้าโปรเจกต์ |

ทางลัด: ไฟล์ `supabase/setup.sql` รวมทั้ง 8 ไฟล์ไว้แล้ว วางครั้งเดียวได้ถ้าฐานข้อมูลยังว่าง
ถ้าเคยรันบางไฟล์ไปแล้ว ให้รันเฉพาะไฟล์ที่ยังไม่ได้รัน (เรียงตามเลขลำดับ)

(ไม่บังคับ) `supabase/seed.sql` เพิ่มทักษะตัวอย่างพร้อมจัดหมวด (รันหลัง 0006)

ถ้าใช้ Supabase CLI: `supabase link --project-ref <ref>` แล้ว `supabase db push`

### 1.4 สร้างบัญชีแอดมิน (ทำครั้งเดียว)

1. **Authentication → Sign In / Providers → Email**: ปิด **"Allow new users to sign up"**
2. **Authentication → Users → Add user → Create new user**: ใส่อีเมล + รหัสผ่านของคุณ และเลือก *Auto Confirm User*
3. ผู้ใช้คนแรกจะได้ role `admin` อัตโนมัติ (trigger ใน `0002_auth.sql`) และ trigger จะปฏิเสธผู้ใช้คนที่สองเสมอ แม้ signup ถูกเปิดโดยไม่ตั้งใจ

### 1.5 รัน

```bash
npm run dev
```

- เว็บ: <http://localhost:3000> (เปลี่ยนเป็น `/en` หรือ `/th` อัตโนมัติ)
- Admin: <http://localhost:3000/login> → **Settings** (โปรไฟล์ EN/TH) → **Skills** (สร้างหมวด เช่น Languages/Backend/Frontend/Database/Tools แล้วกดเข้าหมวดเพื่อเพิ่ม skill) → **Experience** → **Projects**

### การจัดการ Skills

- หน้า **Skills** แสดงการ์ดหมวด กดเข้าไปดูตารางของหมวดนั้น (ชื่อ, โปรเจกต์ที่ใช้, วันที่เพิ่ม)
- กดที่แถวเพื่อแก้ไข skill (ย้ายหมวด/เปลี่ยนไอคอน/ลบอยู่ในหน้าต่างเดียวกัน)
- ลำดับของหมวดบนเว็บ เปลี่ยนด้วยปุ่มลูกศร ← → บนการ์ดหมวด (ระบบเรียงเลขให้เอง)
- skill ที่ไม่มีหมวดจะอยู่ในการ์ด "Other" และแสดงท้ายสุดบนเว็บ
- ในฟอร์มโปรเจกต์ ช่อง Tech stack จัดกลุ่มตามหมวด และกด "Add a technology" เพื่อเพิ่ม skill ใหม่ได้โดยไม่ต้องออกจากฟอร์ม

### ธีมสว่าง/มืด

- ค่าเริ่มต้นเป็นโหมดมืด ปุ่มพระอาทิตย์/พระจันทร์อยู่ที่เมนูบน (และใน Admin) ระบบจำค่าที่เลือกไว้ใน `localStorage` (คีย์ `theme`)
- สีทั้งหมดเป็นตัวแปรใน `src/app/globals.css` (`:root` = สว่าง, `.dark` = มืด รวมถึงสีของโค้ดบล็อก)

### รูปแชร์ลิงก์ (Open Graph)

- หน้าแรก, About, Projects ใช้การ์ดรูปที่สร้างอัตโนมัติ (`opengraph-image.tsx`) ชื่อ ตำแหน่งงาน และ tech
- โปรเจกต์ที่มีรูปปกใช้รูปปก ถ้าไม่มีจะใช้การ์ดที่สร้างอัตโนมัติ
- การ์ดใช้ข้อความภาษาอังกฤษเท่านั้น (ฟอนต์ที่ใช้สร้างรูปไม่มีตัวอักษรไทย)

## ฟีเจอร์เสริม

- **CV**: อัปโหลด PDF หรือวางลิงก์ใน Settings (แยก EN/TH) ปุ่มดาวน์โหลดแสดงที่หน้าแรกและ About
- **Contact form**: ข้อความเข้าตาราง `contact_messages` ผ่านฟังก์ชัน `submit_contact_message` เท่านั้น (จำกัด 3 ข้อความ/ชั่วโมง/ผู้ส่ง และ 30 ข้อความ/ชั่วโมงรวม มี honeypot กันบอท) อ่านได้ที่ **Messages** ในแอดมิน ไม่มีอีเมลแจ้งเตือน ดูกล่องข้อความเป็นระยะ
- **Certifications / Testimonials**: จัดการที่ **Certs & reviews** แสดงที่ About และหน้าแรก (ซ่อนเองถ้าว่าง)

## สองภาษา (EN / TH)

- URL แบบ `/en/...` และ `/th/...` มีปุ่ม EN/TH ที่เมนู จำภาษาที่เลือกไว้ในคุกกี้ `NEXT_LOCALE`
- เข้า `/` ครั้งแรกระบบเลือกภาษาจากเบราว์เซอร์ (`Accept-Language`) ถ้าเป็นไทยไปที่ `/th`
- ข้อความของเว็บ (ปุ่ม หัวข้อ) อยู่ใน `src/i18n/dictionaries/en.ts` และ `th.ts`
- เนื้อหาที่กรอกในแอดมิน (โปรไฟล์ โปรเจกต์ ประสบการณ์ ชื่อหมวด) มีช่อง EN/TH ถ้าไม่กรอกภาษาไทย เว็บจะแสดงภาษาอังกฤษแทน
- หน้าแอดมินเป็นภาษาอังกฤษ
- เพิ่มภาษาใหม่: เพิ่มใน `src/i18n/config.ts`, สร้างไฟล์ dictionary, และเพิ่มคอลัมน์ข้อความในฐานข้อมูล

---

## 2. โครงสร้างโปรเจกต์

```
src/
  app/
    [locale]/        เว็บสาธารณะ (en|th): Home, About, Projects, Projects/[slug]
                     (+ layout, error, not-found, opengraph-image, _actions/contact.ts)
    (auth)/          login + Server Actions (signIn, signOut)
    admin/           dashboard, projects, technologies (Skills: หน้ารวมหมวด + [categoryId]),
                     experience, credentials, messages, settings (+ Server Actions)
    api/upload/      Route Handler อัปโหลดรูป/PDF (admin เท่านั้น)
    sitemap.ts, robots.ts, not-found.tsx, globals.css (สีธีม + สไตล์โค้ดบล็อก)
  components/
    ui/              shadcn/ui
    public/          navbar, hero, terminal, project-card, experience-timeline, footer, ...
    admin/           sidebar, project-form, technology-manager, rich-text-editor, ...
    root-shell.tsx   <html>/<body> + สคริปต์ธีม     theme-toggle.tsx  ปุ่มสลับธีม
  lib/
    supabase/        public (anon, ไม่มี cookie), server (cookie session), proxy (refresh session)
    auth/dal.ts      requireAdmin() / getAdminUser()
    validations/     Zod schemas
    content/         sanitize + syntax highlight, ตรวจชนิดไฟล์รูป
    og.tsx           ตัววาดการ์ดรูปแชร์ลิงก์
  services/          data access: portfolio.ts (public, cached), admin/*, storage.ts, contact.ts
  i18n/              config, dictionaries (en, th), helpers เลือกภาษา
  hooks/ types/
  proxy.ts           เลือกภาษาให้ path ที่ไม่มี /en /th + refresh session ของ /admin, /login, /api/upload
supabase/            migrations + seed.sql + setup.sql (รวมทุก migration)
```

---

## 3. โมเดลความปลอดภัย

| ชั้น | ทำอะไร |
|---|---|
| `proxy.ts` | refresh cookie ของ session และ redirect คนที่ยังไม่ login (เป็นแค่ด่านแรก ไม่ใช่ขอบเขตความปลอดภัย) |
| `requireAdmin()` | เรียก `auth.getUser()` (ตรวจ token กับ Auth server) แล้วเช็ก role ใน `profiles` ถูกเรียกใน admin layout, ทุก service, ทุก Server Action และ upload route |
| Row Level Security | ฐานข้อมูลบังคับเองว่า anon อ่านได้เฉพาะ `published`, เขียนได้เฉพาะ `is_admin()` |
| Zod | ตรวจ input ทุก form ทั้งฝั่ง client และซ้ำฝั่ง server (URL รูปต้องอยู่ใน bucket ของโปรเจกต์) |
| Upload | ต้องเป็นแอดมิน, จำกัด 4 MB, ตรวจ magic bytes (ไม่เชื่อ MIME ของ client), ชื่อไฟล์เป็น UUID, folder อยู่ใน allow-list, ตรวจ Origin |
| Rich text | whitelist ด้วย `sanitize-html` ตอนบันทึกและตอนแสดงผล, ปฏิเสธ `javascript:` และ `<script>` |
| Headers | CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy` (ดู `next.config.ts`) |
| Login | ข้อความ error เดียวกันทั้งอีเมลผิด/รหัสผิด, `next` redirect ตรวจเฉพาะ path ใน `/admin` |

---

## 4. Cache และการอัปเดตเนื้อหา

เปิด `cacheComponents` ไว้: หน้า public ถูก prerender และ cache ด้วย `'use cache'` + tag (`projects`, `technologies`, `profile`)
เมื่อแอดมินบันทึก Server Action จะเรียก `updateTag(...)` ทำให้หน้า public อัปเดตทันที
(ถ้าแก้ข้อมูลตรงใน Supabase Dashboard หน้าเว็บจะอัปเดตเมื่อ cache หมดอายุ ประมาณ 1 ชั่วโมง)

การค้นหาและกรอง technology ในหน้า `/projects` ทำฝั่ง browser จากรายการที่ cache ไว้ จึงไม่ต้องเรียก server เพิ่ม

---

## 5. Deploy ขึ้น Vercel (Phase 8)

1. Push โค้ดขึ้น GitHub/GitLab
2. <https://vercel.com/new> → Import repo (Framework: Next.js ตรวจจับอัตโนมัติ)
3. **Environment Variables** (ทุก environment):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` = โดเมนจริง เช่น `https://yourname.vercel.app`
4. Deploy
5. **Supabase → Authentication → URL Configuration**: ตั้ง *Site URL* เป็นโดเมนจริง
6. ตรวจหลัง deploy:
   - เปิด `/login` เข้าด้วยบัญชีแอดมิน
   - สร้างและ publish โปรเจกต์ → ตรวจ `/projects`
   - ตรวจ `/sitemap.xml` และ `/robots.txt`

หมายเหตุ:
- build ต้องเข้าถึง Supabase ได้ (หน้า public ถูก prerender จากข้อมูลจริง) และต้องรัน migrations ก่อน build ครั้งแรก
- ขนาดรูปจำกัด 4 MB เพราะ Vercel จำกัด request body ของ Function ที่ 4.5 MB
- ถ้าเปลี่ยนโดเมน ให้แก้ `NEXT_PUBLIC_SITE_URL` แล้ว redeploy (ค่านี้ถูก inline ตอน build)

---

## 6. คำสั่ง

| คำสั่ง | ทำอะไร |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | build production |
| `npm run start` | รัน production build |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | ตรวจ type (รัน `npx next typegen` ก่อนถ้าเพิ่ง clone) |

## 7. ข้อจำกัดที่ทราบ

- Technology icon เลือกจากชุดไอคอนใน `src/lib/tech-icons.tsx` (ไม่ใช่โลโก้ของแบรนด์)
- ไฟล์รูปที่อัปโหลดแล้วไม่ได้บันทึกฟอร์ม จะถูกลบทันทีเมื่อกดลบ/แทนที่ในรอบเดียวกัน แต่รูปที่แทรกในเนื้อหา rich text แล้วปิดหน้าโดยไม่บันทึกอาจค้างใน bucket
- Contact form ไม่มีอีเมลแจ้งเตือน ต้องเข้า Admin → Messages เอง และการกันสแปมไม่เด็ดขาด (จำกัดอัตราต่อผู้ส่ง + honeypot)
- รูปของโปรเจกต์ draft ยังเข้าถึงได้ถ้ามี URL ตรงของรูป (bucket เป็น public)
- เปลี่ยน slug ของโปรเจกต์แล้วลิงก์เก่าเป็น 404 (ยังไม่มี redirect)
- ยังไม่จำกัดจำนวนครั้งที่ลองรหัสผ่านตอน login ที่ฝั่งแอป
- CSP ต้องใช้ `'unsafe-inline'` สำหรับสคริปต์ (Next.js ฝัง inline script และไม่ใช้ nonce เพื่อให้หน้า cache ได้)
- รูปแชร์ลิงก์ที่สร้างเองใช้ข้อความอังกฤษเท่านั้น
- ปุ่มและลิงก์เล็กบางจุดบนมือถือยังต่ำกว่า 44px
- ยังไม่มี automated test suite (ตรวจด้วย lint, type-check, build และ smoke test กับ Supabase จำลองระหว่างพัฒนา) และการแก้ล่าสุดหลายรอบ (หน้า Skills แบบกดเข้าหมวด, footer, ธีมสว่าง, OG image, Experience timeline) ตรวจแค่ type-check กับ lint ยังไม่ได้ทดสอบบนเบราว์เซอร์

---

## 8. สิ่งที่ทำไปแล้ว และไฟล์ที่เกี่ยวข้อง

### ฐานโปรเจกต์และข้อมูล

| ทำอะไร | ไฟล์ |
|---|---|
| ตาราง, RLS, storage, trigger แอดมินคนเดียว | `supabase/migrations/…0001–0005*.sql` |
| i18n ในฐานข้อมูล (คอลัมน์ `_th`), หมวดทักษะ, experience, `stage` ของโปรเจกต์ | `…0006_i18n_skills_experience.sql` |
| CV, ฟังก์ชันรับข้อความติดต่อ (จำกัดอัตรา), certifications, testimonials | `…0007_resume_contact_credentials.sql` |
| หมวด "Languages" | `…0008_languages_category.sql` |
| ไฟล์รวมสำหรับฐานข้อมูลใหม่ / ข้อมูลทักษะตัวอย่าง | `supabase/setup.sql`, `supabase/seed.sql` |
| ดึงข้อมูลเว็บสาธารณะ (cache ด้วย tag) | `src/services/portfolio.ts`, `src/lib/cache-tags.ts`, `src/lib/revalidate.ts` |
| ดึง/บันทึกข้อมูลฝั่งแอดมิน | `src/services/admin/*.ts`, `src/lib/actions.ts` (ห่อ Server Action) |
| ตรวจ input ด้วย Zod | `src/lib/validations/*.ts` |

### เว็บสาธารณะ

| ทำอะไร | ไฟล์ |
|---|---|
| เลือกภาษา `/en` `/th` + redirect | `src/proxy.ts`, `src/i18n/*`, `src/components/public/language-switcher.tsx` |
| หน้า Home, About, Projects, Project detail | `src/app/[locale]/page.tsx`, `about/`, `projects/`, `projects/[slug]/` |
| Hero + กล่องเทอร์มินัล | `src/components/public/hero.tsx`, `terminal.tsx` |
| การ์ดโปรเจกต์ (รูปปก, ป้าย stage, tech แยกหมวด, ลิงก์) | `src/components/public/project-card.tsx`, `src/lib/tech-groups.ts` |
| ค้นหา/กรองโปรเจกต์ | `src/components/public/projects-explorer.tsx` |
| แกลเลอรีรูป + lightbox | `src/components/public/image-gallery.tsx` |
| Skills แยกหมวด | `src/components/public/skills.tsx` |
| Experience timeline (การ์ด, สีตามประเภท, จุดเขียวสำหรับงานปัจจุบัน) | `src/components/public/experience-timeline.tsx` |
| Certifications / Testimonials | `src/components/public/credentials.tsx` |
| Contact form + Server Action | `src/components/public/contact-form.tsx`, `contact-section.tsx`, `src/app/[locale]/_actions/contact.ts`, `src/services/contact.ts` |
| Footer 3 คอลัมน์ + ปุ่มกลับขึ้นบน | `src/components/public/footer.tsx` |
| แถบ progress ตอนเลื่อนหน้า, การ์ดยกขึ้นตอนชี้เมาส์ | `src/components/public/scroll-progress.tsx`, `project-card.tsx` |
| ธีมสว่าง/มืด | `src/app/globals.css`, `src/components/root-shell.tsx`, `src/components/theme-toggle.tsx`, `src/hooks/use-is-dark.ts` |
| รูปแชร์ลิงก์ | `src/lib/og.tsx`, `src/app/[locale]/opengraph-image.tsx`, `about/opengraph-image.tsx`, `projects/opengraph-image.tsx`, `projects/[slug]/opengraph-image.tsx` |
| SEO | `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/seo.ts`, `src/lib/site.ts` |

### Admin

| ทำอะไร | ไฟล์ |
|---|---|
| Login, ออกจากระบบ, ตรวจสิทธิ์แอดมิน | `src/app/(auth)/*`, `src/lib/auth/dal.ts`, `src/app/admin/layout.tsx` |
| Dashboard | `src/app/admin/page.tsx` |
| จัดการโปรเจกต์ (ฟอร์ม EN/TH, Tiptap, อัปโหลดรูป, tech picker พร้อมเพิ่ม tech ใหม่) | `src/app/admin/projects/*`, `src/components/admin/project-form.tsx`, `rich-text-editor.tsx`, `image-uploader.tsx`, `technology-picker.tsx` |
| Skills: การ์ดหมวด, ตารางในหมวด, เลื่อนลำดับหมวด | `src/app/admin/technologies/page.tsx`, `[categoryId]/page.tsx`, `actions.ts`, `src/components/admin/technology-manager.tsx`, `src/services/admin/technologies.ts` |
| Experience | `src/app/admin/experience/*`, `src/components/admin/experience-manager.tsx` |
| Certs & reviews | `src/app/admin/credentials/*`, `src/components/admin/credentials-manager.tsx` |
| Messages | `src/app/admin/messages/*`, `src/components/admin/messages-inbox.tsx` |
| Settings (โปรไฟล์ EN/TH, CV) | `src/app/admin/settings/*`, `src/components/admin/settings-form.tsx`, `resume-field.tsx` |
| อัปโหลดรูป/PDF | `src/app/api/upload/route.ts`, `src/services/storage.ts`, `src/lib/upload-client.ts` |

### ประวัติการเปลี่ยนแปลงล่าสุด

- แยก tech ของโปรเจกต์เป็นกลุ่ม (Languages/Backend/Frontend/Database/Tools) และเพิ่ม tech จากฟอร์มโปรเจกต์ได้
- หน้า Admin → Skills เปลี่ยนเป็นแบบกดเข้าหมวด ลดปุ่มซ้ำ (แก้/ลบอยู่ในหน้าต่างแก้ไข) และเปลี่ยนช่อง Order เป็นปุ่มลูกศรเลื่อนหมวด
- ปรับ footer, Experience timeline ให้อ่านง่ายและสวยขึ้น
- ลบไอคอนอีเมลออกจากส่วน Hero (ยังอยู่ที่ About และ footer)
- เพิ่มรูปแชร์ลิงก์, แถบ progress ตอนเลื่อนหน้า, โหมดสว่าง/มืด
