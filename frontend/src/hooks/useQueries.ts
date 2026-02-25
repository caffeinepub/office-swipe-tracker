import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { LeaveType, AttendanceRecord } from '../backend';
import { Principal } from '@dfinity/principal';
import { dateToNanoseconds, getBackendMonth } from '../utils/timeUtils';

// Use anonymous principal for single-user mode
const ANONYMOUS_PRINCIPAL = Principal.anonymous();

// ─── Record Attendance ───────────────────────────────────────────────────────

export interface RecordAttendanceInput {
  date: Date;
  swipeIn: string | null; // "HH:MM"
  swipeOut: string | null; // "HH:MM"
  breakfastTaken: boolean;
  leaveType: LeaveType;
}

export function useRecordAttendance() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: RecordAttendanceInput) => {
      if (!actor) throw new Error('Actor not initialized');

      const dateMidnight = new Date(input.date);
      dateMidnight.setHours(0, 0, 0, 0);
      const dateNs = dateToNanoseconds(dateMidnight);

      let swipeInNs: bigint | null = null;
      let swipeOutNs: bigint | null = null;

      if (input.swipeIn) {
        const [h, m] = input.swipeIn.split(':').map(Number);
        const swipeInDate = new Date(input.date);
        swipeInDate.setHours(h, m, 0, 0);
        swipeInNs = dateToNanoseconds(swipeInDate);
      }

      if (input.swipeOut) {
        const [h, m] = input.swipeOut.split(':').map(Number);
        const swipeOutDate = new Date(input.date);
        swipeOutDate.setHours(h, m, 0, 0);
        swipeOutNs = dateToNanoseconds(swipeOutDate);
      }

      await actor.recordAttendance(
        ANONYMOUS_PRINCIPAL,
        dateNs,
        swipeInNs,
        swipeOutNs,
        input.breakfastTaken,
        input.leaveType
      );
    },
    onSuccess: () => {
      // Invalidate all related queries so weekly and monthly views refresh automatically
      queryClient.invalidateQueries({ queryKey: ['monthly-records'] });
      queryClient.invalidateQueries({ queryKey: ['weekly-summary'] });
      queryClient.invalidateQueries({ queryKey: ['weekly-records'] });
    },
  });
}

// ─── Monthly Records ─────────────────────────────────────────────────────────

export function useMonthlyRecords(year: number, month: number) {
  const { actor, isFetching } = useActor();

  return useQuery<AttendanceRecord[]>({
    queryKey: ['monthly-records', year, month],
    queryFn: async () => {
      if (!actor) return [];
      const backendMonth = getBackendMonth(year, month);
      return actor.getMonthlyRecords(ANONYMOUS_PRINCIPAL, backendMonth);
    },
    enabled: !!actor && !isFetching,
  });
}

// ─── Weekly Summary ───────────────────────────────────────────────────────────

export function useWeeklySummary(weekStart: Date) {
  const { actor, isFetching } = useActor();
  const weekStartNs = dateToNanoseconds(weekStart);

  return useQuery({
    queryKey: ['weekly-summary', weekStart.toISOString()],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getWeeklySummary(ANONYMOUS_PRINCIPAL, weekStartNs);
    },
    enabled: !!actor && !isFetching,
  });
}

// ─── Weekly Records (from monthly records filtered by week) ──────────────────

export function useWeeklyRecords(weekStart: Date) {
  const { actor, isFetching } = useActor();

  // We need records for the week - fetch from the month(s) that overlap
  const year = weekStart.getFullYear();
  const month = weekStart.getMonth() + 1;

  // Also check if week spans into next month
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 4);
  const endMonth = weekEnd.getMonth() + 1;
  const endYear = weekEnd.getFullYear();

  const startMonthBigint = getBackendMonth(year, month);
  const endMonthBigint = getBackendMonth(endYear, endMonth);

  return useQuery<AttendanceRecord[]>({
    queryKey: ['weekly-records', weekStart.toISOString()],
    queryFn: async () => {
      if (!actor) return [];

      const startRecords = await actor.getMonthlyRecords(ANONYMOUS_PRINCIPAL, startMonthBigint);

      let allRecords = [...startRecords];

      // If week spans two months, fetch the next month too
      if (endMonthBigint !== startMonthBigint) {
        const endRecords = await actor.getMonthlyRecords(ANONYMOUS_PRINCIPAL, endMonthBigint);
        allRecords = [...allRecords, ...endRecords];
      }

      // Filter to only records in this week
      const weekStartMs = weekStart.getTime();
      const weekEndMs = weekEnd.getTime() + 86400000; // end of Friday

      return allRecords.filter((r) => {
        const recordMs = Number(r.date / BigInt(1_000_000));
        return recordMs >= weekStartMs && recordMs < weekEndMs;
      });
    },
    enabled: !!actor && !isFetching,
  });
}
