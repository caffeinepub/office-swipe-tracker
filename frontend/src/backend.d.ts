import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Time = bigint;
export interface WeekSummary {
    totalHours: number;
    targetMet: boolean;
    breakfastBonus: number;
    leaveHoursDeducted: number;
}
export interface AttendanceRecord {
    swipeIn?: Time;
    breakfastTaken: boolean;
    date: Time;
    swipeOut?: Time;
    leaveType: LeaveType;
    coreHoursMet: boolean;
}
export enum LeaveType {
    none = "none",
    secondHalf = "secondHalf",
    fullDay = "fullDay",
    firstHalf = "firstHalf"
}
export interface backendInterface {
    getMonthlyRecords(employee: Principal, month: bigint): Promise<Array<AttendanceRecord>>;
    getWeeklySummary(employee: Principal, weekStart: Time): Promise<WeekSummary>;
    recordAttendance(employee: Principal, date: Time, swipeIn: Time | null, swipeOut: Time | null, breakfastTaken: boolean, leaveType: LeaveType): Promise<void>;
}
