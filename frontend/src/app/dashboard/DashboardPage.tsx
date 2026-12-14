import { PartsReservation } from '../parts-reservation/PartsReservation';
import { TechnicianCalendar } from '../technician-calendar/TechnicianCalendar';

// The two feature sections. Layout only: no state, no data call.
export function DashboardPage() {
  return (
    <main className="app-shell">
      <section className="feature">
        <div className="section-head">
          <span className="step">1</span>
          <div>
            <p className="kicker">Feature 1 — Technician Availability Calendar</p>
            <div className="section-title">Who is free, and when</div>
          </div>
        </div>
        <TechnicianCalendar />
      </section>

      <section className="feature">
        <div className="section-head">
          <span className="step">2</span>
          <div>
            <p className="kicker">Feature 2 — Parts Stock Reservation</p>
            <div className="section-title">Hold, confirm and release parts for a job</div>
          </div>
        </div>
        <PartsReservation />
      </section>
    </main>
  );
}
