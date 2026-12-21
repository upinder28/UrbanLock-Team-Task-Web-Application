import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, addMonths, subMonths } from "date-fns";
import api from "../services/api";
import { toast } from "react-toastify";

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasks, setTasks] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/tasks", { params: { limit: 200 } }),
      api.get("/meetings")
    ]).then(([t, m]) => {
      if (t.data.success) setTasks(t.data.tasks);
      if (m.data.success) setMeetings(m.data.meetings);
    }).catch(() => toast.error("Failed to load calendar."))
      .finally(() => setLoading(false));
  }, []);

  const monthStart = startOfMonth(currentDate);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });

  const days = [];
  let d = calStart;
  while (d <= calEnd) { days.push(d); d = addDays(d, 1); }

  const getEvents = (day) => [
    ...tasks.filter((t) => t.dueDate && isSameDay(new Date(t.dueDate), day))
      .map((t) => ({ label: t.title, color: "#2563EB", bg: "#dbeafe", tag: "Task" })),
    ...meetings.filter((m) => isSameDay(new Date(m.date), day))
      .map((m) => ({ label: m.title, color: "#7c3aed", bg: "#ede9fe", tag: "Meeting" })),
  ];

  const selectedEvents = selected ? getEvents(selected) : [];

  if (loading) return <div className="page-loading"><div className="spinner" /></div>;

  return (
    <>
      <div className="page-heading">
        <div><h1>Calendar</h1><p>Task deadlines and meetings at a glance.</p></div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button className="icon-btn blue" onClick={() => setCurrentDate(subMonths(currentDate, 1))}><ChevronLeft size={18} /></button>
          <span style={{ fontSize: 15, fontWeight: 700, color: "#111d3b", minWidth: 130, textAlign: "center" }}>{format(currentDate, "MMMM yyyy")}</span>
          <button className="icon-btn blue" onClick={() => setCurrentDate(addMonths(currentDate, 1))}><ChevronRight size={18} /></button>
          <button className="btn-secondary" style={{ fontSize: 12, height: 36, padding: "0 14px" }} onClick={() => setCurrentDate(new Date())}>Today</button>
        </div>
      </div>

      <div className="panel" style={{ padding: "20px 16px" }}>
        {/* Weekday row */}
        <div className="cal-week-header">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => (
            <div key={w} className="cal-weekday">{w}</div>
          ))}
        </div>

        {/* Days */}
        <div className="cal-grid">
          {days.map((day, i) => {
            const events = getEvents(day);
            const isToday = isSameDay(day, new Date());
            const isSelected = selected && isSameDay(day, selected);
            const inMonth = isSameMonth(day, currentDate);

            return (
              <div
                key={i}
                className={`cal-day${isSelected ? " cal-day-selected" : ""}${isToday ? " cal-day-today" : ""}${!inMonth ? " cal-day-other" : ""}`}
                onClick={() => setSelected(isSameDay(day, selected) ? null : day)}
              >
                <span className={`cal-date-num${isToday ? " cal-date-today" : ""}`}>{format(day, "d")}</span>
                <div className="cal-events">
                  {events.slice(0, 2).map((ev, j) => (
                    <div key={j} className="cal-event-pill" style={{ background: ev.bg, color: ev.color }}>
                      {ev.label.slice(0, 14)}{ev.label.length > 14 ? "…" : ""}
                    </div>
                  ))}
                  {events.length > 2 && <div className="cal-more">+{events.length - 2}</div>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected day detail */}
        {selected && (
          <div className="cal-detail">
            <div style={{ fontWeight: 700, fontSize: 13, color: "#142344", marginBottom: 8 }}>
              {format(selected, "EEEE, MMMM d")}
            </div>
            {selectedEvents.length === 0 ? (
              <p style={{ color: "#94a3b8", fontSize: 12, margin: 0 }}>No events.</p>
            ) : selectedEvents.map((ev, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: ev.color, flexShrink: 0 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: "#1b2948" }}>{ev.label}</span>
                <span style={{ fontSize: 10, background: ev.bg, color: ev.color, padding: "1px 7px", borderRadius: 20, fontWeight: 600 }}>{ev.tag}</span>
              </div>
            ))}
          </div>
        )}

        {/* Legend */}
        <div style={{ display: "flex", gap: 16, marginTop: 12, fontSize: 11 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: "#2563EB", display: "inline-block" }} />
            <span style={{ color: "#66738d" }}>Task</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: "#7c3aed", display: "inline-block" }} />
            <span style={{ color: "#66738d" }}>Meeting</span>
          </div>
        </div>
      </div>
    </>
  );
}
