import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ChevronLeft, ChevronRight, Coffee, Minus } from 'lucide-react';
import { useMonthlyRecords } from '../hooks/useQueries';
import { LeaveType } from '../backend';
import {
  nanosecondsToDate,
  nanosecondsToTimeString,
  formatShortDate,
  formatMonthYear,
  formatHours,
  calculateHours,
  timeStringToHours,
} from '../utils/timeUtils';

function getLeaveLabel(leaveType: LeaveType): string {
  switch (leaveType) {
    case LeaveType.fullDay: return 'Full Day';
    case LeaveType.firstHalf: return 'First Half';
    case LeaveType.secondHalf: return 'Second Half';
    default: return '—';
  }
}

export default function MonthlyPage() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const { data: records = [], isLoading } = useMonthlyRecords(year, month);

  const goToPrevMonth = () => {
    if (month === 1) { setMonth(12); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };

  const goToNextMonth = () => {
    if (month === 12) { setMonth(1); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const goToCurrentMonth = () => {
    setYear(now.getFullYear());
    setMonth(now.getMonth() + 1);
  };

  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;

  // Process records
  const processedRecords = records.map((r) => {
    const date = nanosecondsToDate(r.date);
    const swipeIn = r.swipeIn ? nanosecondsToTimeString(r.swipeIn) : null;
    const swipeOut = r.swipeOut ? nanosecondsToTimeString(r.swipeOut) : null;

    let dailyHours = 0;
    if (r.leaveType !== LeaveType.fullDay && swipeIn && swipeOut) {
      const inH = timeStringToHours(swipeIn);
      const outH = timeStringToHours(swipeOut);
      if (inH >= 7 && outH <= 19 && outH > inH) {
        dailyHours = calculateHours(swipeIn, swipeOut);
      }
    }

    const breakfastBonus = r.breakfastTaken ? 0.5 : 0;

    return { date, swipeIn, swipeOut, dailyHours, breakfastBonus, leaveType: r.leaveType, record: r };
  }).sort((a, b) => a.date.getTime() - b.date.getTime());

  // Totals
  const totalHours = processedRecords.reduce((sum, r) => sum + r.dailyHours, 0);
  const totalBonus = processedRecords.reduce((sum, r) => sum + r.breakfastBonus, 0);
  const leaveDays = processedRecords.filter(r => r.leaveType !== LeaveType.none).length;
  const fullLeaveDays = processedRecords.filter(r => r.leaveType === LeaveType.fullDay).length;
  const halfLeaveDays = processedRecords.filter(r => r.leaveType === LeaveType.firstHalf || r.leaveType === LeaveType.secondHalf).length;
  const workingDays = processedRecords.filter(r => r.leaveType === LeaveType.none).length;
  const breakfastDays = processedRecords.filter(r => r.record.breakfastTaken).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Monthly View</h2>
          <p className="text-muted-foreground mt-1">All attendance records for the selected month.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goToPrevMonth}>
            <ChevronLeft size={16} />
          </Button>
          <Button variant="outline" size="sm" onClick={goToCurrentMonth} disabled={isCurrentMonth}>
            This Month
          </Button>
          <Button variant="outline" size="icon" onClick={goToNextMonth}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      {/* Month Label */}
      <div className="text-center">
        <span className="text-sm font-medium text-muted-foreground bg-muted px-4 py-1.5 rounded-full">
          {formatMonthYear(year, month)}
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground">Working Days</p>
            <p className="text-xl font-bold text-foreground mt-1">{workingDays}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground">Total Hours</p>
            <p className="text-xl font-bold text-primary mt-1">{formatHours(totalHours + totalBonus)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground">Breakfast Days</p>
            <p className="text-xl font-bold text-foreground mt-1">{breakfastDays}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <p className="text-xs text-muted-foreground">Leave Days</p>
            <p className="text-xl font-bold text-foreground mt-1">{leaveDays}</p>
            <p className="text-xs text-muted-foreground">{fullLeaveDays} full · {halfLeaveDays} half</p>
          </CardContent>
        </Card>
      </div>

      {/* Records Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Attendance Records — {formatMonthYear(year, month)}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary border-t-transparent mr-3" />
              Loading records...
            </div>
          ) : processedRecords.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-sm">No records found for {formatMonthYear(year, month)}.</p>
              <p className="text-xs mt-1">Start by adding daily entries.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Swipe In</TableHead>
                    <TableHead>Swipe Out</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Breakfast</TableHead>
                    <TableHead>Leave</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {processedRecords.map((row) => {
                    const isToday = row.date.toDateString() === new Date().toDateString();
                    return (
                      <TableRow key={row.date.toISOString()} className={isToday ? 'bg-primary/5' : ''}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-1.5">
                            <span className={isToday ? 'text-primary font-semibold' : ''}>
                              {row.date.toLocaleDateString('en-GB', { weekday: 'short' })}
                            </span>
                            <span className="text-muted-foreground text-xs">
                              {formatShortDate(row.date)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {row.swipeIn ? (
                            <span className="font-mono text-sm">{row.swipeIn}</span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.swipeOut ? (
                            <span className="font-mono text-sm">{row.swipeOut}</span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.leaveType === LeaveType.fullDay ? (
                            <span className="text-muted-foreground text-xs">Leave</span>
                          ) : (
                            <span>{formatHours(row.dailyHours)}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {row.record.breakfastTaken ? (
                            <Coffee size={14} className="text-primary" />
                          ) : (
                            <Minus size={14} className="text-muted-foreground" />
                          )}
                        </TableCell>
                        <TableCell>
                          {row.leaveType !== LeaveType.none ? (
                            <Badge variant="secondary" className="text-xs">
                              {getLeaveLabel(row.leaveType)}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {row.leaveType === LeaveType.fullDay ? (
                            <span className="text-muted-foreground text-xs">—</span>
                          ) : (
                            <span className="text-primary">{formatHours(row.dailyHours + row.breakfastBonus)}</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={3} className="font-semibold">Monthly Total</TableCell>
                    <TableCell className="font-semibold">{formatHours(totalHours)}</TableCell>
                    <TableCell className="font-semibold text-primary">+{formatHours(totalBonus)}</TableCell>
                    <TableCell>
                      <span className="text-xs text-muted-foreground">{leaveDays} day(s)</span>
                    </TableCell>
                    <TableCell className="text-right font-bold text-primary">
                      {formatHours(totalHours + totalBonus)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
