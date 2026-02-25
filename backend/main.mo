import Time "mo:core/Time";
import Order "mo:core/Order";
import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Iter "mo:core/Iter";
import Array "mo:core/Array";
import Migration "migration";
import Int "mo:core/Int";
import Nat "mo:core/Nat";

(with migration = Migration.run)
actor {
  type LeaveType = { #none; #fullDay; #firstHalf; #secondHalf };

  type AttendanceRecord = {
    date : Time.Time;
    swipeIn : ?Time.Time;
    swipeOut : ?Time.Time;
    breakfastTaken : Bool;
    leaveType : LeaveType;
    coreHoursMet : Bool;
  };

  type WeekSummary = {
    totalHours : Float;
    breakfastBonus : Float;
    leaveHoursDeducted : Float;
    targetMet : Bool;
  };

  module AttendanceRecord {
    public func compare(a : AttendanceRecord, b : AttendanceRecord) : Order.Order {
      Int.compare(a.date, b.date);
    };
  };

  func timeToHours(time : Time.Time) : Float {
    let nanosecondsInHour = 3600000000000;
    time.toFloat() / nanosecondsInHour.toFloat();
  };

  let attendanceData = Map.empty<Principal, List.List<AttendanceRecord>>();

  public shared ({ caller }) func recordAttendance(
    employee : Principal,
    date : Time.Time,
    swipeIn : ?Time.Time,
    swipeOut : ?Time.Time,
    breakfastTaken : Bool,
    leaveType : LeaveType,
  ) : async () {
    let attendanceRecord : AttendanceRecord = {
      date;
      swipeIn;
      swipeOut;
      breakfastTaken;
      leaveType;
      coreHoursMet = false;
    };

    let employeeRecords = switch (attendanceData.get(employee)) {
      case (null) { List.empty<AttendanceRecord>() };
      case (?records) { records };
    };

    employeeRecords.add(attendanceRecord);
    attendanceData.add(employee, employeeRecords);
  };

  public query ({ caller }) func getMonthlyRecords(employee : Principal, month : Int) : async [AttendanceRecord] {
    switch (attendanceData.get(employee)) {
      case (null) { return [] };
      case (?records) {
        let filteredRecords = records.filter(
          func(record) {
            let recordMonth = (record.date / (1000000000 * 60 * 60 * 24 * 30)).toNat();
            recordMonth == month;
          }
        );
        filteredRecords.toArray().sort();
      };
    };
  };

  public query ({ caller }) func getWeeklySummary(employee : Principal, weekStart : Time.Time) : async WeekSummary {
    switch (attendanceData.get(employee)) {
      case (null) {
        return {
          totalHours = 0.0;
          breakfastBonus = 0.0;
          leaveHoursDeducted = 0.0;
          targetMet = false;
        };
      };
      case (?records) {
        let weekEnd = weekStart + (7 * 24 * 60 * 60 * 1000000000);
        var totalHours : Float = 0;
        var breakfastBonus : Float = 0;
        var leaveHoursDeducted : Float = 0;
        let filteredRecords = records.filter(
          func(record) {
            let recordDate = record.date;
            recordDate >= weekStart and recordDate < weekEnd
          }
        ).toArray();
        for (record in filteredRecords.values()) {
          switch (record.leaveType) {
            case (#none) {
              switch (record.swipeIn, record.swipeOut) {
                case (?swipeInTime, ?swipeOutTime) {
                  let inHour = timeToHours(swipeInTime);
                  let outHour = timeToHours(swipeOutTime);
                  if (inHour >= 7 and inHour <= 19 and outHour >= 7 and outHour <= 19) {
                    totalHours += outHour - inHour;
                    if (record.breakfastTaken) { breakfastBonus += 0.5 };
                  };
                };
                case (_, _) {}; // Ignore if not both present
              };
            };
            case (#fullDay) { leaveHoursDeducted += 8.5 };
            case (#firstHalf) {
              switch (record.swipeIn) {
                case (?swipeInTime) {
                  let inHour = timeToHours(swipeInTime);
                  if (inHour <= 13.0 and inHour >= 7.0) { leaveHoursDeducted += 4.25 };
                };
                case (null) {};
              };
            };
            case (#secondHalf) {
              switch (record.swipeOut) {
                case (?swipeOutTime) {
                  let outHour = timeToHours(swipeOutTime);
                  if (outHour >= 12.5 and outHour <= 19.0) { leaveHoursDeducted += 4.25 };
                };
                case (null) {};
              };
            };
          };
        };
        let totalWithBonus = totalHours + (if (totalHours + breakfastBonus > 45.0) { 45.0 - totalHours } else {
          breakfastBonus
        });
        let finalTotal = totalWithBonus + leaveHoursDeducted;
        let targetMet = finalTotal >= 42.5;
        {
          totalHours;
          breakfastBonus;
          leaveHoursDeducted;
          targetMet;
        };
      };
    };
  };
};

