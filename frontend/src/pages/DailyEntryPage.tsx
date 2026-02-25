import { useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Loader2, Clock, Coffee, CalendarCheck, AlertCircle, CheckCircle2 } from 'lucide-react';
import { LeaveType } from '../backend';
import { useRecordAttendance } from '../hooks/useQueries';
import {
  isValidTimeRange,
  isValidFirstHalfLeave,
  isValidSecondHalfLeave,
  calculateHours,
  checkCoreHours,
  formatHours,
  timeStringToHours,
} from '../utils/timeUtils';

interface FormErrors {
  swipeIn?: string;
  swipeOut?: string;
  leave?: string;
  general?: string;
}

// Parse a "YYYY-MM-DD" date string as a local date (not UTC)
function parseDateStringLocal(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export default function DailyEntryPage() {
  const today = new Date().toISOString().split('T')[0];
  const [date, setDate] = useState(today);
  const [swipeIn, setSwipeIn] = useState('09:00');
  const [swipeOut, setSwipeOut] = useState('18:00');
  const [breakfastTaken, setBreakfastTaken] = useState(false);
  const [leaveType, setLeaveType] = useState<LeaveType>(LeaveType.none);
  const [errors, setErrors] = useState<FormErrors>({});

  const mutation = useRecordAttendance();

  const isFullDayLeave = leaveType === LeaveType.fullDay;

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!isFullDayLeave) {
      if (!swipeIn) {
        newErrors.swipeIn = 'Swipe-in time is required';
      } else if (!isValidTimeRange(swipeIn)) {
        newErrors.swipeIn = 'Swipe-in must be between 7:00 AM and 7:00 PM';
      }

      if (!swipeOut) {
        newErrors.swipeOut = 'Swipe-out time is required';
      } else if (!isValidTimeRange(swipeOut)) {
        newErrors.swipeOut = 'Swipe-out must be between 7:00 AM and 7:00 PM';
      }

      if (swipeIn && swipeOut && !newErrors.swipeIn && !newErrors.swipeOut) {
        if (timeStringToHours(swipeOut) <= timeStringToHours(swipeIn)) {
          newErrors.swipeOut = 'Swipe-out must be after swipe-in';
        }
      }

      if (leaveType === LeaveType.firstHalf && swipeIn) {
        if (!isValidFirstHalfLeave(swipeIn)) {
          newErrors.leave = 'First-half leave requires swipe-in before 1:00 PM';
        }
      }

      if (leaveType === LeaveType.secondHalf && swipeOut) {
        if (!isValidSecondHalfLeave(swipeOut)) {
          newErrors.leave = 'Second-half leave requires swipe-out after 12:30 PM';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      // Parse the date string as local time to avoid UTC offset issues
      const localDate = parseDateStringLocal(date);

      await mutation.mutateAsync({
        date: localDate,
        swipeIn: isFullDayLeave ? null : swipeIn,
        swipeOut: isFullDayLeave ? null : swipeOut,
        breakfastTaken,
        leaveType,
      });
      toast.success('Attendance recorded successfully!', {
        description: `Entry saved for ${localDate.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'long' })}`,
      });
    } catch {
      toast.error('Failed to save attendance', {
        description: 'Please try again.',
      });
    }
  };

  // Live preview calculations
  const canPreview = !isFullDayLeave && swipeIn && swipeOut &&
    isValidTimeRange(swipeIn) && isValidTimeRange(swipeOut) &&
    timeStringToHours(swipeOut) > timeStringToHours(swipeIn);

  const previewHours = canPreview ? calculateHours(swipeIn, swipeOut) : 0;
  const previewTotal = previewHours + (breakfastTaken ? 0.5 : 0);
  const coreHoursMet = canPreview ? checkCoreHours(swipeIn, swipeOut) : false;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Daily Entry</h2>
        <p className="text-muted-foreground mt-1">Record your swipe-in and swipe-out times for the day.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Date */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarCheck size={16} className="text-primary" />
              Date
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full"
              required
            />
          </CardContent>
        </Card>

        {/* Leave Type */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Leave Type</CardTitle>
            <CardDescription>Select if you are on leave today</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Select value={leaveType} onValueChange={(v) => { setLeaveType(v as LeaveType); setErrors({}); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={LeaveType.none}>No Leave</SelectItem>
                <SelectItem value={LeaveType.fullDay}>Full Day Leave</SelectItem>
                <SelectItem value={LeaveType.firstHalf}>First Half Leave (morning off)</SelectItem>
                <SelectItem value={LeaveType.secondHalf}>Second Half Leave (afternoon off)</SelectItem>
              </SelectContent>
            </Select>
            {leaveType === LeaveType.firstHalf && (
              <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
                <AlertCircle size={14} className="text-amber-600" />
                <AlertDescription className="text-amber-700 dark:text-amber-400 text-xs">
                  First-half leave: swipe-in must be before 1:00 PM
                </AlertDescription>
              </Alert>
            )}
            {leaveType === LeaveType.secondHalf && (
              <Alert className="border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800">
                <AlertCircle size={14} className="text-amber-600" />
                <AlertDescription className="text-amber-700 dark:text-amber-400 text-xs">
                  Second-half leave: swipe-out must be after 12:30 PM
                </AlertDescription>
              </Alert>
            )}
            {errors.leave && (
              <Alert variant="destructive">
                <AlertCircle size={14} />
                <AlertDescription>{errors.leave}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Swipe Times */}
        {!isFullDayLeave && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Clock size={16} className="text-primary" />
                Swipe Times
              </CardTitle>
              <CardDescription>Valid range: 7:00 AM – 7:00 PM</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="swipeIn">Swipe In</Label>
                  <Input
                    id="swipeIn"
                    type="time"
                    value={swipeIn}
                    min="07:00"
                    max="19:00"
                    onChange={(e) => { setSwipeIn(e.target.value); setErrors(prev => ({ ...prev, swipeIn: undefined })); }}
                    className={errors.swipeIn ? 'border-destructive' : ''}
                  />
                  {errors.swipeIn && (
                    <p className="text-xs text-destructive">{errors.swipeIn}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="swipeOut">Swipe Out</Label>
                  <Input
                    id="swipeOut"
                    type="time"
                    value={swipeOut}
                    min="07:00"
                    max="19:00"
                    onChange={(e) => { setSwipeOut(e.target.value); setErrors(prev => ({ ...prev, swipeOut: undefined })); }}
                    className={errors.swipeOut ? 'border-destructive' : ''}
                  />
                  {errors.swipeOut && (
                    <p className="text-xs text-destructive">{errors.swipeOut}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Breakfast */}
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <Checkbox
                id="breakfast"
                checked={breakfastTaken}
                onCheckedChange={(v) => setBreakfastTaken(!!v)}
              />
              <div className="flex items-center gap-2">
                <Coffee size={16} className="text-primary" />
                <Label htmlFor="breakfast" className="cursor-pointer font-medium">
                  Had breakfast at office
                </Label>
                <Badge variant="secondary" className="text-xs">+0.5 hrs</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Live Preview */}
        {canPreview && (
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-primary">Today's Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-xs text-muted-foreground">Office Hours</p>
                  <p className="text-lg font-bold text-foreground">{formatHours(previewHours)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">With Bonus</p>
                  <p className="text-lg font-bold text-primary">{formatHours(previewTotal)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Core Hours</p>
                  <div className="flex items-center justify-center gap-1 mt-1">
                    {coreHoursMet ? (
                      <CheckCircle2 size={18} className="text-success" />
                    ) : (
                      <AlertCircle size={18} className="text-warning" />
                    )}
                    <span className={`text-sm font-medium ${coreHoursMet ? 'text-success' : 'text-warning'}`}>
                      {coreHoursMet ? 'Met' : 'Missed'}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {isFullDayLeave && (
          <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
            <CardContent className="pt-5">
              <p className="text-sm text-amber-700 dark:text-amber-400 text-center">
                Full day leave — 8.5 hours will be credited toward your weekly target.
              </p>
            </CardContent>
          </Card>
        )}

        <Button
          type="submit"
          className="w-full"
          size="lg"
          disabled={mutation.isPending}
        >
          {mutation.isPending ? (
            <>
              <Loader2 size={16} className="animate-spin mr-2" />
              Saving...
            </>
          ) : (
            'Save Attendance'
          )}
        </Button>
      </form>
    </div>
  );
}
