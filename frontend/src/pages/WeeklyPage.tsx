import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronLeft, ChevronRight, CheckCircle2, AlertCircle, Coffee, Minus } from 'lucide-react';
import { useWeeklySummary, useWeeklyRecords } from '../hooks/useQueries';
import { AttendanceRecord, LeaveType } from '../backend';
import {
  getWeekMonday,
  getWeekDays,
  formatWeekRange,
  formatShortDate,
  nanosecondsToTimeString,
  nanosecondsToDate,
  formatHours,
  calculateHours,
  checkCoreHours,
  timeStringToHours,
} from '../utils/timeUtils';

const WEEKLY_TARGET = 42.5;
const WEEKLY_MAX = 45;

function getLeaveLabel(leaveType: LeaveType): string {
  switch (leaveType) {
    case LeaveType.fullDay: return 'Full Day';
    case LeaveType.firstHalf: return 'First Half';
    case LeaveType.secondHalf: return 'Second Half';
    default: return '—';
  }
}

function getLeaveBadgeVariant(leaveType: LeaveType): 'default' | 'secondary' | 'outline' | 'destructive' {
  if (leaveType === LeaveType.none) return 'outline';
  return 'secondary';
}

interface DayRowData {
  date: Date;
  record: AttendanceRecord | null;
  swipeIn: string | null;
  swipeOut: string | null;
  dailyHours: number;
  breakfastBonus: number;
  leaveType: LeaveType;
  coreHoursMet: boolean;
  isLeaveDay: boolean;
}

export default function WeeklyPage() {
  const [currentMonday, setCurrentMonday] = useState(() => getWeekMonday(new Date()));

  const weekDays = getWeekDays(currentMonday);
  const { data: summary, isLoading: summaryLoading } = useWeeklySummary(currentMonday);
  const { data: records = [], isLoading: recordsLoading } = useWeeklyRecords(currentMonday);

  const isLoading = summaryLoading || recordsLoading;

  const goToPrevWeek = () => {
    const prev = new Date(currentMonday);
    prev.setDate(prev.getDate() - 7);
    setCurrentMonday(prev);
  };

  const goToNextWeek = () => {
    const next = new Date(currentMonday);
    next.setDate(next.getDate() + 7);
    setCurrentMonday(next);
  };

  const goToCurrentWeek = () => {
    setCurrentMonday(getWeekMonday(new Date()));
  };

  // Build day rows
  const dayRows: DayRowData[] = weekDays.map((day) => {
    const dayMs = day.getTime();
    const record = records.find((r) => {
      const rMs = Number(r.date / BigInt(1_000_000));
      const rDate = new Date(rMs);
      return rDate.getFullYear() === day.getFullYear() &&
        rDate.getMonth() === day.getMonth() &&
        rDate.getDate() === day.getDate();
    }) || null;

    if (!record) {
      return { date: day, record: null, swipeIn: null, swipeOut: null, dailyHours: 0, breakfastBonus: 0, leaveType: LeaveType.none, coreHoursMet: false, isLeaveDay: false };
    }

    const isFullDay = record.leaveType === LeaveType.fullDay;
    const swipeIn = record.swipeIn ? nanosecondsToTimeString(record.swipeIn) : null;
    const swipeOut = record.swipeOut ? nanosecondsToTimeString(record.swipeOut) : null;

    let dailyHours = 0;
    let coreHoursMet = false;

    if (!isFullDay && swipeIn && swipeOut) {
      const inH = timeStringToHours(swipeIn);
      const outH = timeStringToHours(swipeOut);
      if (inH >= 7 && outH <= 19 && outH > inH) {
        dailyHours = calculateHours(swipeIn, swipeOut);
        coreHoursMet = checkCoreHours(swipeIn, swipeOut);
      }
    }

    const breakfastBonus = record.breakfastTaken ? 0.5 : 0;

    return {
      date: day,
      record,
      swipeIn,
      swipeOut,
      dailyHours,
      breakfastBonus,
      leaveType: record.leaveType,
      coreHoursMet,
      isLeaveDay: record.leaveType !== LeaveType.none,
    };
  });

  const totalWorked = summary?.totalHours ?? 0;
  const totalBonus = summary?.breakfastBonus ?? 0;
  const totalLeave = summary?.leaveHoursDeducted ?? 0;
  const targetMet = summary?.targetMet ?? false;
  const grandTotal = totalWorked + totalBonus + totalLeave;
  const progressPct = Math.min((grandTotal / WEEKLY_TARGET) * 100, 100);
  const remaining = Math.max(WEEKLY_TARGET - grandTotal, 0);

  const isCurrentWeek = currentMonday.toDateString() === getWeekMonday(new Date()).toDateString();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Weekly Summary</h2>
          <p className="text-muted-foreground mt-1">Target: {WEEKLY_TARGET} hrs/week (max {WEEKLY_MAX} hrs with breakfast)</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goToPrevWeek}>
            <ChevronLeft size={16} />
          </Button>
          <Button variant="outline" size="sm" onClick={goToCurrentWeek} disabled={isCurrentWeek}>
            This Week
          </Button>
          <Button variant="outline" size="icon" onClick={goToNextWeek}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      {/* Week Range */}
      <div className="text-center">
        <span className="text-sm font-medium text-muted-foreground bg-muted px-4 py-1.5 rounded-full">
          {formatWeekRange(currentMonday)}
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground">Hours Worked</p>
            <p className="text-xl font-bold text-foreground mt-1">{formatHours(totalWorked)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground">Breakfast Bonus</p>
            <p className="text-xl font-bold text-primary mt-1">+{formatHours(totalBonus)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground">Leave Credit</p>
            <p className="text-xl font-bold text-foreground mt-1">+{formatHours(totalLeave)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className={`text-xl font-bold mt-1 ${targetMet ? 'text-success' : 'text-warning'}`}>
              {formatHours(grandTotal)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Progress */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Weekly Progress</CardTitle>
            {summary && (
              <Badge variant={targetMet ? 'default' : 'secondary'} className={targetMet ? 'bg-success text-white' : ''}>
                {targetMet ? (
                  <><CheckCircle2 size={12} className="mr-1" /> Target Met</>
                ) : (
                  <><AlertCircle size={12} className="mr-1" /> {formatHours(remaining)} remaining</>
                )}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          <Progress value={progressPct} className="h-3" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{formatHours(grandTotal)} completed</span>
            <span>{WEEKLY_TARGET} hrs target</span>
          </div>
        </CardContent>
      </Card>

      {/* Daily Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Daily Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary border-t-transparent mr-3" />
              Loading...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Day</TableHead>
                    <TableHead>Swipe In</TableHead>
                    <TableHead>Swipe Out</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Breakfast</TableHead>
                    <TableHead>Leave</TableHead>
                    <TableHead>Core Hours</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dayRows.map((row) => {
                    const isToday = row.date.toDateString() === new Date().toDateString();
                    return (
                      <TableRow key={row.date.toISOString()} className={isToday ? 'bg-primary/5' : ''}>
                        <TableCell className="font-medium">
                          <div>
                            <span className={isToday ? 'text-primary font-semibold' : ''}>
                              {row.date.toLocaleDateString('en-GB', { weekday: 'short' })}
                            </span>
                            <span className="text-muted-foreground text-xs ml-1">
                              {formatShortDate(row.date)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {row.isLeaveDay && row.leaveType === LeaveType.fullDay ? (
                            <span className="text-muted-foreground text-xs">—</span>
                          ) : row.swipeIn ? (
                            <span className="font-mono text-sm">{row.swipeIn}</span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.isLeaveDay && row.leaveType === LeaveType.fullDay ? (
                            <span className="text-muted-foreground text-xs">—</span>
                          ) : row.swipeOut ? (
                            <span className="font-mono text-sm">{row.swipeOut}</span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.record ? (
                            row.leaveType === LeaveType.fullDay ? (
                              <span className="text-muted-foreground text-xs">Leave</span>
                            ) : (
                              <span className="font-medium">{formatHours(row.dailyHours)}</span>
                            )
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.record?.breakfastTaken ? (
                            <Coffee size={14} className="text-primary" />
                          ) : (
                            <Minus size={14} className="text-muted-foreground" />
                          )}
                        </TableCell>
                        <TableCell>
                          {row.record ? (
                            <Badge variant={getLeaveBadgeVariant(row.leaveType)} className="text-xs">
                              {getLeaveLabel(row.leaveType)}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.record && row.leaveType === LeaveType.none ? (
                            row.coreHoursMet ? (
                              <CheckCircle2 size={16} className="text-success" />
                            ) : (
                              <AlertCircle size={16} className="text-warning" />
                            )
                          ) : (
                            <Minus size={14} className="text-muted-foreground" />
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Core Hours Legend */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <CheckCircle2 size={13} className="text-success" />
          <span>Core hours met (9:30 AM – 4:00 PM)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <AlertCircle size={13} className="text-warning" />
          <span>Core hours missed</span>
        </div>
      </div>
    </div>
  );
}
