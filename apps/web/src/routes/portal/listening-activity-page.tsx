import { useState } from 'react';
import { Link, useParams, Navigate } from 'react-router';
import {
  Headphones,
  Play,
  Pause,
  FileText,
  CheckCircle2,
  ListChecks,
  Video,
} from 'lucide-react';
import { ActivityQuizTracker } from '../../components/portal/activity-quiz-tracker';
import { PortalVideoPlayer } from '../../components/portal/portal-video-player';
import {
  ActivityPageShell,
  ActivitySectionHeading,
} from '../../components/portal/portal-section-primitives';
import { getMergedListeningActivities } from '../../data/api-client/guestbook-client';
import { formatQuestionsCount } from '../../lib/arabic-format';
import { useSpeechPlayer } from '../../lib/speech-player';

export default function ListeningActivityPage() {
  const { activitySlug } = useParams<{ activitySlug: string }>();
  const [showTranscript, setShowTranscript] = useState(false);

  const listeningActivities = getMergedListeningActivities();
  const activityIndex = listeningActivities.findIndex((a) => a.slug === activitySlug);
  const activity = listeningActivities[activityIndex];

  const audioSource = activity?.audioUrl || activity?.audioScript;
  const { isPlaying: isPlayingAudio, toggle: toggleSpeech } = useSpeechPlayer(audioSource);

  if (!activity) return <Navigate to="/listening" replace />;

  const nextActivity = listeningActivities[activityIndex + 1];

  return (
    <ActivityPageShell
      backTo="/listening"
      backLabel="العودة لأنشطة الاستماع"
      positionLabel={`نشاط #${activityIndex + 1} من ${listeningActivities.length}`}
      eyebrow="محور الاستماع والفهم السمعي"
      titleAr={activity.titleAr}
      titleEn={activity.titleEn}
      description="استمعي للمقطع بتركيز مرة أو أكثر دون استعجال، ثم أجيبي على أسئلة الفهم السمعي بالأسفل."
      tone="purple"
      icon={Headphones}
      metaChips={[
        ...(activity.mediaUrl
          ? [{ label: 'فيديو كرتوني تفاعلي', icon: Video }]
          : [{ label: 'محادثة صوتية ناطقة', icon: Headphones }]),
        ...(activity.questions.length > 0
          ? [{ label: `${formatQuestionsCount(activity.questions.length)} للاستماع`, icon: ListChecks }]
          : []),
      ]}
      infoCardTitle="نصائح الاستماع"
      infoCardItems={[
        'استمعي أولاً دون قراءة النص المسموع لاختبار فهمكِ.',
        'يمكنكِ إعادة تشغيل المقطع أو إظهار النص عند الحاجة.',
        'أجيبي على الأسئلة لحساب نقاطكِ في محور الاستماع.',
      ]}
      nextActivity={
        nextActivity
          ? { to: `/listening/${nextActivity.slug}`, label: `النشاط التالي: ${nextActivity.titleAr}` }
          : undefined
      }
    >
      {/* Media / Video / Audio Card */}
      <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-xs backdrop-blur-xl sm:p-7">
        <ActivitySectionHeading
          icon={activity.mediaUrl ? Video : Headphones}
          title={activity.mediaUrl ? 'المقطع المرئي التفاعلي' : 'المقطع الصوتي المباشر'}
          description="شغّلي المقطع واستمعي جيداً، ويمكنكِ عرض النص المسموع للمراجعة بعد المحاولة."
          tone="purple"
        />

        {activity.mediaUrl ? (
          <PortalVideoPlayer
            src={activity.mediaUrl}
            poster={activity.posterUrl}
            title={activity.titleEn}
          />
        ) : (
          <div className="rounded-2xl border border-purple-100 bg-gradient-to-br from-purple-50/70 via-white to-pink-50/40 p-5 text-center sm:p-8">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-md shadow-purple-600/20">
              <Headphones className="h-7 w-7 shrink-0" />
            </div>
            <h3 className="text-lg font-black text-slate-950 sm:text-xl">تشغيل المحادثة</h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs font-semibold text-slate-600 sm:text-sm">
              استمعي للمحادثة الإنجليزية بتركيز، ثم انتقلي لأسئلة الفهم في الأسفل
            </p>

            <div className="mt-5 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={toggleSpeech}
                className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl px-6 text-xs font-black shadow-md transition-all cursor-pointer active:scale-95 sm:w-auto sm:text-sm ${
                  isPlayingAudio
                    ? 'animate-pulse bg-amber-500 text-slate-950 shadow-amber-500/25'
                    : 'bg-purple-700 text-white shadow-purple-700/20 hover:bg-purple-800'
                }`}
              >
                {isPlayingAudio ? (
                  <>
                    <Pause className="h-4 w-4 shrink-0" />
                    <span>إيقاف مؤقت للصوت</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 shrink-0 fill-white" />
                    <span>تشغيل المحادثة الصوتية</span>
                  </>
                )}
              </button>

              {activity.audioScript && (
                <button
                  type="button"
                  onClick={() => setShowTranscript((s) => !s)}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-700 shadow-xs transition cursor-pointer hover:bg-slate-50 sm:w-auto sm:text-sm"
                >
                  <FileText className="h-4 w-4 shrink-0 text-purple-600" />
                  <span>{showTranscript ? 'إخفاء النص' : 'عرض نص المحادثة (Transcript)'}</span>
                </button>
              )}
            </div>

            {showTranscript && activity.audioScript && (
              <div
                className="mt-5 w-full animate-page-enter rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-inner sm:p-5"
                dir="ltr"
              >
                <span className="mb-2 block text-[10px] font-black uppercase tracking-wider text-purple-700">
                  Audio Script:
                </span>
                <p className="select-text whitespace-pre-line text-xs font-medium leading-relaxed text-slate-800 sm:text-sm">
                  {activity.audioScript}
                </p>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Comprehension Questions */}
      {activity.questions.length > 0 && (
        <section>
          <ActivitySectionHeading
            icon={CheckCircle2}
            title="أسئلة الفهم والاستيعاب السمعي"
            description="أجيبي على الأسئلة بناءً على ما استمعتِ إليه في المقطع."
            badge={formatQuestionsCount(activity.questions.length)}
            tone="purple"
          />
          <ActivityQuizTracker
            key={activity.slug}
            activitySlug={activity.slug}
            activityTitle={activity.titleAr}
            axis="listening"
            questions={activity.questions}
          />
        </section>
      )}

      <div className="flex justify-start">
        <Link
          to="/listening"
          className="text-xs font-black text-purple-700 transition hover:text-purple-900"
        >
          استعراض جميع أنشطة الاستماع ←
        </Link>
      </div>
    </ActivityPageShell>
  );
}
