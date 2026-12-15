import { ExternalLink, Mic, Sparkles, Square, Volume2 } from 'lucide-react';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { PortalNav, PortalFooter } from '../../components/portal/portal-nav';
import {
  PortalSectionHeader,
  SkillIndexHero,
} from '../../components/portal/portal-section-primitives';
import { useSpeechPlayer } from '../../lib/speech-player';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';

interface SpeakingLink {
  titleAr: string;
  titleEn: string;
  description: string;
  url: string;
}

const speakingLinks: SpeakingLink[] = [
  {
    titleAr: 'تقديم نفسكِ',
    titleEn: 'Introducing Yourself',
    description: 'تدرّبي على تقديم نفسكِ بالإنجليزية مع محادثات تفاعلية تحاكي مواقف حقيقية.',
    url: 'https://engnovate.com/ai-conversations/introducing-yourself',
  },
  {
    titleAr: 'وصف روتينكِ اليومي',
    titleEn: 'Describing Your Daily Routine',
    description: 'تعلّمي كيف تتحدثين بطلاقة عن يومكِ وروتينكِ المعتاد من الصباح حتى المساء.',
    url: 'https://engnovate.com/ai-conversations/describing-your-daily-routine',
  },
  {
    titleAr: 'تمارين مخارج الحروف والنطق',
    titleEn: 'Pronunciation & IPA Chart',
    description: 'حسّني مخارج الحروف ونطق الكلمات الإنجليزية الصعبة مع مخطط الأصوات الصوتي.',
    url: 'https://engnovate.com/pronunciation-exercises',
  },
];

interface PronunciationLabItem {
  phrase: string;
  ipa: string;
  hintAr: string;
}

const pronunciationLabItems: PronunciationLabItem[] = [
  {
    phrase: 'Think',
    ipa: '/θɪŋk/',
    hintAr:
      'أخرجي طرف لسانكِ قليلاً بين أسنانكِ مع دفع الهواء دون اهتزاز الأوتار الصوتية (صوت θ المهموس).',
  },
  {
    phrase: 'This',
    ipa: '/ðɪs/',
    hintAr:
      'نفس موضع اللسان بين الأسنان لكن مع اهتزاز الأوتار الصوتية (صوت ð المجهور).',
  },
  {
    phrase: 'Vision',
    ipa: '/ˈvɪʒ.ən/',
    hintAr: 'صوت الجيم الفرنسية الهادئة (ʒ) وسط الكلمة قبل نهاية المقطع -ən.',
  },
  {
    phrase: 'Water',
    ipa: '/ˈwɔː.tər/',
    hintAr: 'في النطق الأمريكي تُنطق التاء بين حرفي علة كأنها د خفيفة سريعة (Flap T).',
  },
  {
    phrase: 'Comfortable',
    ipa: '/ˈkʌmf.tə.bəl/',
    hintAr: 'ادمجي المقاطع بسلاسة: «كَمف-تَ-بُل» بدل تشديد كل مقطع على حدة.',
  },
  {
    phrase: 'Schedule',
    ipa: '/ˈʃed.juːl/',
    hintAr: 'النطق الأشيع: «شيد-يول»، وليس «سكيدول».',
  },
];

const dailySpeakPhrases: { phrase: string; meaningAr: string }[] = [
  { phrase: 'Good morning! How are you today?', meaningAr: 'صباح الخير! كيف حالكِ اليوم؟' },
  { phrase: 'Could you repeat that, please?', meaningAr: 'هل يمكنكِ إعادة ذلك من فضلكِ؟' },
  { phrase: 'I would like a cup of tea, please.', meaningAr: 'أود كوباً من الشاي من فضلك.' },
  { phrase: 'Excuse me, where is the library?', meaningAr: 'عذراً، أين تقع المكتبة؟' },
  { phrase: 'That sounds like a great idea!', meaningAr: 'تبدو فكرة رائعة!' },
  { phrase: 'Thank you so much for your help.', meaningAr: 'شكراً جزيلاً على مساعدتكِ.' },
];

function PronounceButton({ text, className = 'mt-3' }: { text: string; className?: string }) {
  const { isPlaying, toggle } = useSpeechPlayer(text);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`استمعي إلى نطق: ${text}`}
      className={`${className} inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-black transition cursor-pointer active:scale-95 ${
        isPlaying
          ? 'border-amber-300 bg-amber-50 text-amber-900'
          : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900'
      }`}
    >
      {isPlaying ? (
        <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
      ) : (
        <Volume2 className="h-3.5 w-3.5 shrink-0" />
      )}
      <span>{isPlaying ? 'إيقاف الاستماع' : 'استمعي للنطق الصحيح 🔊'}</span>
    </button>
  );
}

export default function SpeakingIndexPage() {
  const summary = useStudentProgressSummary();

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <SkillIndexHero
          tone="amber"
          icon={Mic}
          axisBadge="محور المحادثة والنطق"
          countBadge="معمل النطق الصوتي السريع"
          extraBadge={`${speakingLinks.length} روابط محادثة خارجية`}
          titleAr="المحادثة والنطق"
          titleEn="Speaking"
          description="أنشطة تفاعلية لتطوير الطلاقة ومخارج الحروف الإنجليزية بدقة مع معمل التدريب الصوتي الفوري داخل الصفحة."
          primaryAction={{
            to: '#pronunciation-lab',
            label: 'انتقلي لمعمل النطق الصوتي',
            isExternal: true,
          }}
          studentName={summary.identity?.name}
          rightPanel={
            <div className="rounded-3xl border border-white/15 bg-white/10 p-4 shadow-lg shadow-slate-950/10 backdrop-blur-xl sm:p-5">
              <p className="text-[10px] font-black tracking-wide text-amber-300">محتويات المعمل</p>
              <p className="mt-1 text-2xl font-black text-white">تدريب صوتي فوري</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-center">
                <span className="rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2">
                  <span className="block text-base font-black tabular-nums text-white">
                    {pronunciationLabItems.length}
                  </span>
                  <span className="block text-[9px] font-bold text-white/60">بطاقات مخارج حروف</span>
                </span>
                <span className="rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2">
                  <span className="block text-base font-black tabular-nums text-white">
                    {dailySpeakPhrases.length}
                  </span>
                  <span className="block text-[9px] font-bold text-white/60">عبارات يومية ناطقة</span>
                </span>
              </div>
              <p className="mt-3 text-[11px] font-semibold leading-5 text-white/75">
                استمعي للنطق الصحيح وكرّري الجمل بصوت واضح لتعزيز الثقة في التحدث.
              </p>
            </div>
          }
        />

        {/* Interactive Pronunciation Lab */}
        <section
          id="pronunciation-lab"
          className="mt-10 scroll-mt-24 animate-page-enter sm:mt-14"
        >
          <PortalSectionHeader
            eyebrow="تدريب مباشر داخل الصفحة"
            title="معمل النطق الصوتي السريع"
            subtitle="اضغطي زر الاستماع على أي بطاقة أو عبارة لتسمعي النطق الصحيح مباشرة دون مغادرة الصفحة."
            icon={Sparkles}
            tone="amber"
            action={
              <span className="text-xs font-bold text-amber-800" dir="ltr">
                Interactive Pronunciation Lab
              </span>
            }
          />

          <div className="rounded-3xl border border-amber-200/80 bg-white/95 p-5 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-xl sm:p-7">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {pronunciationLabItems.map((item) => (
                <div
                  key={item.phrase}
                  className="flex flex-col rounded-2xl border border-amber-100 bg-gradient-to-br from-white via-white/95 to-amber-50/40 p-4 shadow-2xs transition hover:border-amber-300 hover:shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-black text-slate-950" dir="ltr">
                      {item.phrase}
                    </span>
                    <span
                      className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800"
                      dir="ltr"
                    >
                      {item.ipa}
                    </span>
                  </div>
                  <p className="mt-2 flex-1 text-xs font-semibold leading-relaxed text-slate-600">
                    {item.hintAr}
                  </p>
                  <PronounceButton text={item.phrase} />
                </div>
              ))}
            </div>

            <h3 className="mb-3 mt-8 flex items-center gap-2 text-base font-black text-slate-950">
              <Mic className="h-4 w-4 shrink-0 text-amber-600" />
              <span>عبارات يومية جاهزة للتدريب</span>
            </h3>
            <div className="space-y-2.5">
              {dailySpeakPhrases.map((item) => (
                <div
                  key={item.phrase}
                  className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 sm:text-sm" dir="ltr">
                      {item.phrase}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-500">{item.meaningAr}</p>
                  </div>
                  <PronounceButton text={item.phrase} className="shrink-0" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* External Conversation Gateways */}
        <section className="mt-10 animate-page-enter sm:mt-14">
          <PortalSectionHeader
            eyebrow="روابط خارج منصة English Spark"
            title="محادثات تفاعلية موجّهة (موقع خارجي)"
            subtitle="تنتقل بكِ البطاقات التالية إلى موقع Engnovate الخارجي خارج منصة English Spark للتدرب على المحادثة التفاعلية ومخطط الأصوات الصوتي (IPA)."
            icon={Mic}
            tone="amber"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {speakingLinks.map((item) => (
              <a
                key={item.url}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-200/85 bg-white/95 p-5 shadow-xs ring-1 ring-slate-900/5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-amber-300 hover:shadow-xl hover:shadow-amber-900/10 sm:p-6"
              >
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-md shadow-slate-900/10 transition-transform duration-300 group-hover:scale-105">
                      <Mic className="h-5 w-5 shrink-0" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-black text-amber-900">
                      <span>موقع خارجي · engnovate.com</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </span>
                  </div>

                  <h3 className="text-base font-black text-slate-950 transition-colors group-hover:text-amber-950 sm:text-lg">
                    {item.titleAr}
                  </h3>
                  <p className="mt-0.5 text-xs font-bold tracking-wider text-amber-700" dir="ltr">
                    {item.titleEn}
                  </p>
                  <p className="mt-3 text-xs font-semibold leading-relaxed text-slate-600 sm:text-sm">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <p className="mb-2.5 text-center text-[11px] font-bold text-amber-800">
                    تنبيه: ينقلكِ هذا الزر إلى موقع خارجي خارج المنصة
                  </p>
                  <span className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-4 py-3 text-xs font-black text-white shadow-md shadow-amber-500/20 transition-all group-hover:from-amber-600 group-hover:to-orange-600 sm:text-sm">
                    <span>الانتقال إلى الموقع الخارجي (Engnovate)</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </span>
                </div>
              </a>
            ))}
          </div>
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}
