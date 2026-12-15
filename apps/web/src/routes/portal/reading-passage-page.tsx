import { Link, useParams, Navigate } from 'react-router';
import {
  BookText,
  Volume2,
  VolumeX,
  CheckCircle2,
  ListChecks,
  Clock3,
} from 'lucide-react';
import { ActivityQuizTracker } from '../../components/portal/activity-quiz-tracker';
import {
  ActivityPageShell,
  ActivitySectionHeading,
} from '../../components/portal/portal-section-primitives';
import { getMergedReadingPassages } from '../../data/api-client/guestbook-client';
import { formatQuestionsCount } from '../../lib/arabic-format';
import { useSpeechPlayer } from '../../lib/speech-player';

export default function ReadingPassagePage() {
  const { passageSlug } = useParams<{ passageSlug: string }>();
  const readingPassages = getMergedReadingPassages();
  const passageIndex = readingPassages.findIndex((p) => p.slug === passageSlug);
  const passage = readingPassages[passageIndex];

  const { isPlaying: isPlayingAudio, toggle: toggleSpeech } = useSpeechPlayer(passage?.text);

  if (!passage) return <Navigate to="/reading" replace />;

  const nextPassage = readingPassages[passageIndex + 1];

  return (
    <ActivityPageShell
      backTo="/reading"
      backLabel="العودة لقائمة النصوص"
      positionLabel={`نص #${passageIndex + 1} من ${readingPassages.length}`}
      eyebrow="محور القراءة والفهم"
      titleAr={passage.titleAr}
      titleEn={passage.titleEn}
      description="اقرئي النص بتمعّن واستمعي للنطق الصحيح عند الحاجة، ثم أجيبي على أسئلة الاستيعاب."
      tone="sky"
      icon={BookText}
      metaChips={[
        ...(passage.questions.length > 0
          ? [{ label: `${formatQuestionsCount(passage.questions.length)} للفهم`, icon: ListChecks }]
          : []),
        { label: 'قراءة واستماع تفاعلي', icon: Clock3 },
      ]}
      headerAction={
        typeof window !== 'undefined' && 'speechSynthesis' in window ? (
          <button
            type="button"
            onClick={toggleSpeech}
            className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-black shadow-xs transition cursor-pointer active:scale-95 ${
              isPlayingAudio
                ? 'bg-amber-300 text-slate-950'
                : 'border border-white/25 bg-white/15 text-white hover:bg-white/25'
            }`}
            aria-label={isPlayingAudio ? 'إيقاف القراءة الصوتية' : 'استمعي للنص بالإنجليزي'}
          >
            {isPlayingAudio ? (
              <>
                <VolumeX className="h-4 w-4 shrink-0" />
                <span>إيقاف القراءة</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 shrink-0" />
                <span>استمعي للنص صوتياً</span>
              </>
            )}
          </button>
        ) : undefined
      }
      infoCardTitle="خطوات القراءة الفاعلة"
      infoCardItems={[
        'اقرئي النص مرة أولى لفهم الفكرة العامة.',
        'استخدمي القراءة الصوتية لضبط نطق الكلمات الجديدة.',
        'تحقّقي من إجاباتكِ في أسئلة الفهم بالأسفل.',
      ]}
      nextActivity={
        nextPassage
          ? { to: `/reading/${nextPassage.slug}`, label: `النص التالي: ${nextPassage.titleAr}` }
          : undefined
      }
    >
      {/* Reading Passage Container */}
      <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-xs backdrop-blur-xl sm:p-7">
        <ActivitySectionHeading
          icon={BookText}
          title="النص الإنجليزي"
          description="يمكنكِ تحديد أي جملة أو الاستماع للنص بالكامل من أعلى الصفحة."
          tone="sky"
        />

        <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5 sm:p-8">
          <p
            className="select-text text-base font-medium leading-relaxed tracking-wide text-slate-800 sm:text-xl sm:leading-[2.2]"
            dir="ltr"
          >
            {passage.text}
          </p>
        </div>
      </section>

      {/* Comprehension Quiz */}
      {passage.questions.length > 0 && (
        <section>
          <ActivitySectionHeading
            icon={CheckCircle2}
            title="أسئلة الفهم والاستيعاب"
            description="أجيبي على الأسئلة للتأكد من فهمكِ لمفردات وأفكار النص."
            badge={formatQuestionsCount(passage.questions.length)}
            tone="sky"
          />
          <ActivityQuizTracker
            key={passage.slug}
            activitySlug={passage.slug}
            activityTitle={passage.titleAr}
            axis="reading"
            questions={passage.questions}
          />
        </section>
      )}

      <div className="flex justify-start">
        <Link
          to="/reading"
          className="text-xs font-black text-sky-700 transition hover:text-sky-900"
        >
          استعراض جميع نصوص القراءة ←
        </Link>
      </div>
    </ActivityPageShell>
  );
}
