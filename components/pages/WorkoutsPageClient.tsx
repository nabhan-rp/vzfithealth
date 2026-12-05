'use client';

import dynamic from 'next/dynamic';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

const WorkoutHubPanel = dynamic(
  () => import('@/components/fit/WorkoutHubPanel').then((mod) => mod.WorkoutHubPanel),
  {
    loading: () => <ModuleLoadingSkeleton rows={5} />,
  }
);

export function WorkoutsPageClient() {
  const { lang, bmiHistory, workouts, addWorkout, deleteWorkout } = useVzWorkspace();
  const userWeightKg = bmiHistory[0]?.weightKg ?? 67.2;

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="fit"
        routePath="/workouts"
        breadcrumbLabel={lang === 'id' ? 'Latihan' : 'Workouts'}
        title={
          lang === 'id'
            ? 'Log Workout Harian & Timer Interval'
            : 'Daily Workout Log & Interval Timer'
        }
        description={
          lang === 'id'
            ? 'Pantau progres target 150 menit/minggu WHO, catat latihan terkalibrasi MET, dan jalankan stopwatch interval langsung.'
            : 'Track your 150 min/week WHO target, log MET-calibrated workouts, and run a live interval stopwatch.'
        }
      />

      <WorkoutHubPanel
        lang={lang}
        workouts={workouts}
        userWeightKg={userWeightKg}
        weeklyMinuteGoal={150}
        onAddWorkout={addWorkout}
        onDeleteWorkout={deleteWorkout}
      />
    </div>
  );
}
