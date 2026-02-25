import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

module {
  type LeaveType = { #none; #fullDay; #firstHalf; #secondHalf };

  type OldActor = {
    attendanceData : Map.Map<Principal, List.List<{
      date : Time.Time;
      swipeIn : ?Time.Time;
      swipeOut : ?Time.Time;
      breakfastTaken : Bool;
      leaveType : LeaveType;
      coreHoursMet : Bool;
    }>>;
  };

  type NewActor = { attendanceData : Map.Map<Principal, List.List<{ date : Time.Time; swipeIn : ?Time.Time; swipeOut : ?Time.Time; breakfastTaken : Bool; leaveType : LeaveType; coreHoursMet : Bool }>> };

  public func run(old : OldActor) : NewActor { old };
};
