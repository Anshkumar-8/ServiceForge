import type { MouseEvent } from 'react';
import imgHome from '../../assets/how-it-works/01-home.png';
import imgBookingError from '../../assets/how-it-works/02-booking-error.png';
import imgHeld from '../../assets/how-it-works/03-held.png';
import imgConfirmed from '../../assets/how-it-works/04-confirmed.png';
import imgError from '../../assets/how-it-works/05-error.png';
import { BARS, CELLS, FILL_COLOR, cellFill } from './cellFill';
import './HowItWorksPage.css';

// Presentation only: this page explains the app, it calls no API.
// In-page links: a plain href="#map" would be read as a route by the hash router, so the click
// is intercepted and the section is scrolled into view without changing the address (AC-13.4).
export function onJump(e: MouseEvent, id: string): void {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function HowItWorksPage() {
  return (
    <div className="how-it-works">
      <main className="app-shell hw">
        <div className="hw-hero">
          <p className="hkick hero-kick">How the application works</p>
          <h2 className="hw-title">From a click in the browser to a rule in the server</h2>
          <p className="hw-sub">A field service platform. Dispatchers see which technician is free and book jobs, and they hold, confirm and release spare parts for those jobs. This page walks through every moving part with pictures.</p>
          <nav className="hw-nav" aria-label="On this page">
            <a href="#map" onClick={e => onJump(e, 'map')}>1 · System map</a><a href="#screens" onClick={e => onJump(e, 'screens')}>2 · The screens</a><a href="#booking" onClick={e => onJump(e, 'booking')}>3 · Booking a job</a><a href="#parts" onClick={e => onJump(e, 'parts')}>4 · Reserving parts</a><a href="#api" onClick={e => onJump(e, 'api')}>5 · API</a><a href="#ai" onClick={e => onJump(e, 'ai')}>6 · AI layer</a><a href="#built" onClick={e => onJump(e, 'built')}>7 · How it was built</a><a href="#modernization" onClick={e => onJump(e, 'modernization')}>8 · Modernization</a><a href="#demo" onClick={e => onJump(e, 'demo')}>9 · Demo script</a>
          </nav>
        </div>
      <section id="map">
        <p className="hkick">1 · System map</p>
        <h2>Who talks to whom</h2>
        <p className="lead">Two clients use the same backend: a person in the browser, and an AI dispatcher agent through the MCP server. There is no database. Data lives in memory and is seeded at startup, so restarting the backend resets it.</p>
        <div className="hcard">
        <svg viewBox="0 0 1040 330" role="img" aria-label="System architecture diagram">
          <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5b6b7c"/></marker></defs>
          {/* clients */}
          <rect x="20" y="30" width="210" height="80" rx="14" fill="#e6f0fb" stroke="#1b5fa8"/>
          <text x="125" y="62" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0b1f36">Dispatcher (person)</text>
          <text x="125" y="84" textAnchor="middle" fontSize="13" fill="#5b6b7c">Browser</text>
          <rect x="20" y="210" width="210" height="80" rx="14" fill="#fdf0dc" stroke="#d97706"/>
          <text x="125" y="242" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0b1f36">AI dispatcher agent</text>
          <text x="125" y="264" textAnchor="middle" fontSize="13" fill="#5b6b7c">Claude Code</text>
          {/* middle */}
          <rect x="290" y="30" width="210" height="80" rx="14" fill="#fff" stroke="#11304f" strokeWidth="2"/>
          <text x="395" y="62" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0b1f36">React UI</text>
          <text x="395" y="84" textAnchor="middle" fontSize="13" fill="#5b6b7c">port 4200 · 2 sections</text>
          <rect x="290" y="210" width="210" height="80" rx="14" fill="#fff" stroke="#11304f" strokeWidth="2"/>
          <text x="395" y="242" textAnchor="middle" fontSize="16" fontWeight="700" fill="#0b1f36">MCP server (TypeScript)</text>
          <text x="395" y="264" textAnchor="middle" fontSize="13" fill="#5b6b7c">6 tools · 5 guardrails</text>
          {/* backend */}
          <rect x="570" y="95" width="230" height="140" rx="14" fill="#11304f"/>
          <text x="685" y="128" textAnchor="middle" fontSize="17" fontWeight="700" fill="#fff">Spring Boot 3 REST API</text>
          <text x="685" y="150" textAnchor="middle" fontSize="13" fill="#b9cbe0">Java 21 · port 8080</text>
          <rect x="590" y="166" width="90" height="48" rx="8" fill="#1b4670"/><text x="635" y="187" textAnchor="middle" fontSize="12" fill="#fff">Controllers</text><text x="635" y="203" textAnchor="middle" fontSize="11" fill="#b9cbe0">HTTP + errors</text>
          <rect x="690" y="166" width="90" height="48" rx="8" fill="#1b4670"/><text x="735" y="187" textAnchor="middle" fontSize="12" fill="#fff">Services</text><text x="735" y="203" textAnchor="middle" fontSize="11" fill="#b9cbe0">the rules</text>
          {/* store */}
          <rect x="860" y="105" width="160" height="120" rx="14" fill="#fff" stroke="#f28c28" strokeWidth="2"/>
          <text x="940" y="145" textAnchor="middle" fontSize="15" fontWeight="700" fill="#0b1f36">In-memory store</text>
          <text x="940" y="168" textAnchor="middle" fontSize="12" fill="#5b6b7c">3 technicians · 3 jobs</text>
          <text x="940" y="186" textAnchor="middle" fontSize="12" fill="#5b6b7c">5 parts · reservations</text>
          <text x="940" y="206" textAnchor="middle" fontSize="11" fill="#b45309">resets on restart</text>
          {/* arrows */}
          <path d="M230 70H288" stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar)"/>
          <path d="M500 70C540 70 540 120 568 130" fill="none" stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar)"/>
          <text x="520" y="62" fontSize="11" fill="#5b6b7c">HTTP / JSON</text>
          <path d="M230 250H288" stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar)"/>
          <text x="236" y="240" fontSize="11" fill="#5b6b7c">stdio</text>
          <path d="M500 250C540 250 540 200 568 190" fill="none" stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar)"/>
          <path d="M800 165H858" stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar)"/>
          <text x="300" y="320" fontSize="12" fill="#5b6b7c">The MCP server is a client of the same API. It does not touch the data directly.</text>
        </svg>
        </div>
      </section>

      <section id="screens">
        <p className="hkick">2 · The screens</p>
        <h2>What the user sees</h2>
        <p className="lead">One page, two feature sections. Everything below was captured from the running app.</p>
        <div className="hcard"><div className="shot"><img src={imgHome} alt="Full ServiceForge page" /></div>
          <p className="cap"><b>Left to right, top to bottom:</b> technician chips (the dark one is selected), that technician's jobs with status pills, the booking form, the parts table with a stock level bar per part (amber = last one, grey = out), the reservation form, and the reservations list.</p></div>
        <div className="grid2">
          <div className="hcard"><div className="shot"><img src={imgBookingError} alt="Booking rejected" /></div><p className="cap"><b>A rejected booking.</b> The reason comes from the server and is shown in red.</p></div>
          <div className="hcard"><div className="shot"><img src={imgConfirmed} alt="Reservation confirmed" /></div><p className="cap"><b>A confirmed reservation.</b> The status pill turns green and the Confirm button goes away.</p></div>
        </div>
      </section>

      <section id="booking">
        <p className="hkick">3 · Feature 1</p>
        <h2>Booking a job: the 45-minute rule</h2>
        <p className="lead">A technician needs 45 minutes of travel time between jobs. The server refuses any booking that is closer than that to another non-cancelled job. Below is the real example from the demo data: Jordan Reyes works 09:00 to 11:00 and 14:00 to 15:30.</p>
        <div className="hcard">
        <svg viewBox="0 0 1040 250" role="img" aria-label="Timeline showing the 45 minute buffer">
          <defs><pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#fdf0dc"/><line x1="0" y1="0" x2="0" y2="8" stroke="#e0a85a" strokeWidth="3"/></pattern></defs>
          {/* axis 08:00 to 16:00 : x = 60 + (h-8)*115 */}
          <line x1="60" y1="150" x2="980" y2="150" stroke="#9fb0c2" strokeWidth="2"/>
          <g fontSize="12" fill="#5b6b7c" textAnchor="middle">
            <text x="60" y="176">08:00</text><text x="175" y="176">09:00</text><text x="290" y="176">10:00</text><text x="405" y="176">11:00</text><text x="520" y="176">12:00</text><text x="635" y="176">13:00</text><text x="750" y="176">14:00</text><text x="865" y="176">15:00</text><text x="980" y="176">16:00</text>
          </g>
          <rect x="175" y="108" width="230" height="40" rx="8" fill="#11304f"/><text x="290" y="133" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Acme Corp 09:00-11:00</text>
          <rect x="405" y="108" width="86" height="40" fill="url(#hatch)" stroke="#d97706" strokeDasharray="4 3"/><text x="448" y="100" textAnchor="middle" fontSize="11" fill="#b45309">+45 min buffer</text>
          <rect x="750" y="108" width="172" height="40" rx="8" fill="#11304f"/><text x="836" y="133" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Northwind 14:00-15:30</text>
          <rect x="664" y="108" width="86" height="40" fill="url(#hatch)" stroke="#d97706" strokeDasharray="4 3"/><text x="707" y="100" textAnchor="middle" fontSize="11" fill="#b45309">45 min before</text>
          {/* attempts */}
          <rect x="280" y="30" width="135" height="30" rx="8" fill="#fde8e8" stroke="#b42323"/><text x="347" y="50" textAnchor="middle" fontSize="12" fontWeight="700" fill="#b42323">10:00-11:00 overlaps</text>
          <rect x="452" y="30" width="135" height="30" rx="8" fill="#fde8e8" stroke="#b42323"/><text x="519" y="50" textAnchor="middle" fontSize="12" fontWeight="700" fill="#b42323">11:30-12:30 too close</text>
          <rect x="507" y="200" width="140" height="30" rx="8" fill="#e3f5ee" stroke="#14805c"/><text x="577" y="220" textAnchor="middle" fontSize="12" fontWeight="700" fill="#14805c">12:00-13:00 accepted</text>
          <path d="M347 62V104M519 62V104" stroke="#b42323" strokeWidth="2" strokeDasharray="3 3"/>
          <path d="M577 198V152" stroke="#14805c" strokeWidth="2"/>
        </svg>
        <p className="cap"><b>Verified in the browser:</b> the 10:00 and 11:30 attempts were rejected with the message "already has a job ... including a 45-minute travel buffer", and 12:00 to 13:00 was accepted and appeared in the table.</p>
        </div>
        <div className="hcard">
          <div className="hstep"><span className="n">1</span><p>Pick a technician. The UI loads <code>GET /api/technicians/&#123;id&#125;/jobs</code> and sorts by start time.</p></div>
          <div className="hstep"><span className="n">2</span><p>Fill name, start and end, then press <b>Book job</b>. Empty fields show "Fill in customer name, start time, and end time" without calling the server.</p></div>
          <div className="hstep"><span className="n">3</span><p><code>POST /api/jobs</code>. The availability service checks every other non-cancelled job of that technician against the 45-minute buffer.</p></div>
          <div className="hstep"><span className="n">4</span><p>Conflict: the server answers with an error and the UI shows its message. Free: the job is saved, the form clears, and the list reloads.</p></div>
        </div>
      </section>

      <section id="parts">
        <p className="hkick">4 · Feature 2</p>
        <h2>Reserving parts: the life of a reservation</h2>
        <p className="lead">A reservation is a promise that a part is set aside for a job. Stock is never edited directly. <b>Available is calculated</b>: on hand minus reservations that are held or confirmed on jobs that are not cancelled.</p>
        <div className="hcard">
        <svg viewBox="0 0 1040 230" role="img" aria-label="Reservation state diagram">
          <defs><marker id="ar2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5b6b7c"/></marker></defs>
          <circle cx="50" cy="90" r="12" fill="#11304f"/>
          <path d="M62 90H182" stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar2)"/><text x="122" y="80" textAnchor="middle" fontSize="12" fill="#5b6b7c">Reserve</text>
          <rect x="186" y="55" width="150" height="70" rx="14" fill="#e6f0fb" stroke="#1b5fa8" strokeWidth="2"/><text x="261" y="86" textAnchor="middle" fontSize="18" fontWeight="700" fill="#1b5fa8">HELD</text><text x="261" y="108" textAnchor="middle" fontSize="12" fill="#5b6b7c">stock set aside</text>
          <path d="M336 90H506" stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar2)"/><text x="421" y="80" textAnchor="middle" fontSize="12" fill="#5b6b7c">Confirm</text>
          <rect x="510" y="55" width="170" height="70" rx="14" fill="#e3f5ee" stroke="#14805c" strokeWidth="2"/><text x="595" y="86" textAnchor="middle" fontSize="18" fontWeight="700" fill="#14805c">CONFIRMED</text><text x="595" y="108" textAnchor="middle" fontSize="12" fill="#5b6b7c">still set aside</text>
          <path d="M680 90H830" stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar2)"/><text x="755" y="80" textAnchor="middle" fontSize="12" fill="#5b6b7c">Release</text>
          <rect x="834" y="55" width="180" height="70" rx="14" fill="#eceff3" stroke="#8a97a6" strokeWidth="2"/><text x="924" y="86" textAnchor="middle" fontSize="18" fontWeight="700" fill="#5d6875">RELEASED</text><text x="924" y="108" textAnchor="middle" fontSize="12" fill="#5b6b7c">stock back, row leaves list</text>
          <path d="M261 125C261 190 800 190 900 128" fill="none" stroke="#5b6b7c" strokeWidth="2" strokeDasharray="5 4" markerEnd="url(#ar2)"/><text x="560" y="196" textAnchor="middle" fontSize="12" fill="#5b6b7c">Release is allowed from HELD too</text>
          <rect x="40" y="150" width="190" height="60" rx="10" fill="#fde8e8" stroke="#b42323"/><text x="135" y="174" textAnchor="middle" fontSize="12" fontWeight="700" fill="#b42323">Reserve more than available</text><text x="135" y="193" textAnchor="middle" fontSize="12" fill="#b42323">rejected with a message</text>
        </svg>
        </div>
        <div className="hcard">
          <p style={{ margin: '0 0 10px' }}><b>Real run for CAP-40UF (Capacitor 40uF), checked in the browser:</b></p>
          <svg viewBox="0 0 1040 150" role="img" aria-label="Stock bar before and after">
            <g fontSize="13" textAnchor="middle" fill="#1c2733">
              <text x="130" y="22" fontWeight="700">Start</text>
              <text x="390" y="22" fontWeight="700">After Reserve</text>
              <text x="650" y="22" fontWeight="700">After Confirm</text>
              <text x="910" y="22" fontWeight="700">After Release</text>
            </g>
            {/* each bar 200 wide: 10 cells of 20 */}
            {BARS.map((bar, bi) => (
              <g key={bi}>
                {CELLS.map(i => (
                  <rect key={i} x={bar.x + i * 20 + 0.5} y="40" width="18" height="44" rx="4" fill={FILL_COLOR[cellFill(bi, i)]} />
                ))}
              </g>
            ))}
            <g fontSize="12" textAnchor="middle" fill="#5b6b7c">
              <text x="130" y="112">available 10 of 10</text><text x="390" y="112">available 9 of 10</text><text x="650" y="112">available 9 of 10</text><text x="910" y="112">available 10 of 10</text>
              <text x="130" y="132">no reservations</text><text x="390" y="132">1 HELD</text><text x="650" y="132">1 CONFIRMED (not freed)</text><text x="910" y="132">back to normal</text>
            </g>
          </svg>
          <p className="cap">Confirming does not change the number: a confirmed part is still committed to the job. Only Release gives it back.</p>
        </div>
        <div className="grid2">
          <div className="hcard"><div className="shot"><img src={imgHeld} alt="Held reservation" /></div><p className="cap"><b>HELD:</b> blue pill, Confirm and Release both available, stock bar for CAP-40UF is one cell shorter.</p></div>
          <div className="hcard"><div className="shot"><img src={imgError} alt="Out of stock error" /></div><p className="cap"><b>Out of stock:</b> reserving the Thermostat (0 available) is refused: "insufficient stock for THM-STD: requested 1, available 0".</p></div>
        </div>
      </section>

      <section id="api">
        <p className="hkick">5 · The API</p>
        <h2>Every endpoint, and who uses it</h2>
        <div className="hcard" style={{ padding: '0', overflow: 'auto' }}><table>
          <thead><tr><th>Method and path</th><th>Does</th><th>Used by</th></tr></thead>
          <tbody>
            <tr><td><code>GET /api/technicians</code></td><td>List technicians</td><td><span className="tag t-info">UI</span></td></tr>
            <tr><td><code>GET /api/technicians/&#123;id&#125;/jobs</code></td><td>One technician's jobs</td><td><span className="tag t-info">UI</span></td></tr>
            <tr><td><code>GET /api/technicians/&#123;id&#125;/availability</code></td><td>Is this window free (45-minute buffer applied)?</td><td><span className="tag t-grey">MCP</span></td></tr>
            <tr><td><code>POST /api/jobs</code></td><td>Book a job; refuses conflicts</td><td><span className="tag t-info">UI</span></td></tr>
            <tr><td><code>GET /api/jobs</code></td><td>All jobs</td><td><span className="tag t-grey">MCP</span></td></tr>
            <tr><td><code>GET /api/parts</code> · <code>/api/parts/&#123;sku&#125;</code></td><td>Stock with the calculated available figure</td><td><span className="tag t-info">UI</span> <span className="tag t-grey">MCP</span></td></tr>
            <tr><td><code>GET /api/parts/low-stock?threshold=N</code></td><td>Feature 4: parts whose available is N or less, lowest first (digits only, no changes to stock)</td><td><span className="tag t-grey">API only</span></td></tr>
            <tr><td><code>POST /api/parts/&#123;sku&#125;/reservations</code></td><td>Hold a quantity for a job (idempotent by request id)</td><td><span className="tag t-info">UI</span> <span className="tag t-grey">MCP</span></td></tr>
            <tr><td><code>POST /api/reservations/&#123;id&#125;/confirm</code></td><td>HELD to CONFIRMED</td><td><span className="tag t-info">UI</span></td></tr>
            <tr><td><code>DELETE /api/reservations/&#123;id&#125;</code></td><td>Release; the row leaves the list</td><td><span className="tag t-info">UI</span> <span className="tag t-grey">MCP</span></td></tr>
            <tr><td><code>GET /api/reservations</code></td><td>Current reservations</td><td><span className="tag t-info">UI</span> <span className="tag t-grey">MCP</span></td></tr>
          </tbody></table></div>
        <p className="note">Errors always come back as a small JSON body with a <code>message</code>. That message is exactly what the red box shows. The API also has a second route set (<code>/api/jobs/&#123;jobId&#125;/reservations</code>, <code>/confirm</code>, <code>/release</code>) which the screen does not call.</p>
      </section>

      <section id="ai">
        <p className="hkick">6 · The AI layer</p>
        <h2>The MCP dispatcher and its guardrails</h2>
        <p className="lead">An AI agent can run the same operations as the screen, but only through six named tools, and with safety limits that don't depend on the model behaving.</p>
        <div className="grid3">
          <div className="hcard"><b>Read tools (always on)</b><p className="cap">get_jobs · get_technician_availability · get_part_stock · list_reservations</p></div>
          <div className="hcard"><b>Write tools (off by default)</b><p className="cap">reserve_part · release_part. They need the scope switched on <i>and</i> <code>confirmed: true</code>.</p></div>
          <div className="hcard"><b>Other guardrails</b><p className="cap">Outputs are sanitised so job notes can't act as instructions, and the server caps the number of calls.</p></div>
        </div>
        <p className="note"><b>Honest limit:</b> the model's <code>confirmed</code> flag is not proof that a human approved. It is a speed bump, not a lock.</p>
      </section>

      <section id="built">
        <p className="hkick">7 · How it was built</p>
        <h2>Ten days, one pipeline</h2>
        <p className="lead">Each feature moves through defined stages, with artifacts passed forward. Spec and design approval are human checkpoints; Review is a recommendation, and merge requires explicit human approval.</p>
        <div className="hcard">
        <svg viewBox="0 0 1040 130" role="img" aria-label="Pipeline stages">
          <defs><marker id="ar3" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5b6b7c"/></marker></defs>
          <g fontSize="13" fontWeight="700" textAnchor="middle" fill="#0b1f36">
            <rect x="10" y="30" width="120" height="60" rx="12" fill="#fff" stroke="#11304f"/><text x="70" y="65">Memory read</text>
            <rect x="160" y="30" width="110" height="60" rx="12" fill="#fdf0dc" stroke="#d97706" strokeWidth="2"/><text x="215" y="58">BA</text><text x="215" y="76" fontSize="11" fontWeight="400" fill="#5b6b7c">spec gate</text>
            <rect x="300" y="30" width="120" height="60" rx="12" fill="#fdf0dc" stroke="#d97706" strokeWidth="2"/><text x="360" y="58">Design</text><text x="360" y="76" fontSize="11" fontWeight="400" fill="#5b6b7c">design gate</text>
            <rect x="450" y="30" width="120" height="60" rx="12" fill="#fff" stroke="#11304f"/><text x="510" y="65">Developer</text>
            <rect x="600" y="30" width="110" height="60" rx="12" fill="#fff" stroke="#11304f"/><text x="655" y="65">Tester</text>
            <rect x="740" y="30" width="120" height="60" rx="12" fill="#fff" stroke="#11304f"/><text x="800" y="58">Review</text><text x="800" y="76" fontSize="11" fontWeight="400" fill="#5b6b7c">recommendation</text>
            <rect x="890" y="30" width="140" height="60" rx="12" fill="#fff" stroke="#11304f"/><text x="960" y="65">Memory write</text>
          </g>
          <g stroke="#5b6b7c" strokeWidth="2" markerEnd="url(#ar3)"><path d="M130 60H158"/><path d="M270 60H298"/><path d="M420 60H448"/><path d="M570 60H598"/><path d="M710 60H738"/><path d="M860 60H888"/></g>
          <text x="520" y="118" textAnchor="middle" fontSize="12" fill="#5b6b7c">Guardrails across all stages: secrets hook before writes · tests re-run after edits · job notes are data, never instructions</text>
        </svg>
        </div>
        <div className="grid3">
          <div className="hcard"><b>Days 1-3</b><p className="cap">Learned the app; fixed the overlap bug and wrote a rule; planned parts reservation (ADR, design review, blueprint).</p></div>
          <div className="hcard"><b>Days 4-5</b><p className="cap">Designed project memory, then built a small store with a retain/discard filter and a 500-token read cap.</p></div>
          <div className="hcard"><b>Days 6-7</b><p className="cap">Built the MCP dispatcher, then added guardrails and attacked them to prove they hold.</p></div>
          <div className="hcard"><b>Day 8</b><p className="cap">Rebuilt the full reservation feature; each requirement traced to a test; broke the code on purpose to prove tests fail.</p></div>
          <div className="hcard"><b>Days 9-10</b><p className="cap">Independent review with a Ship / No-Ship verdict and a secrets hook; one gate script ties it together; Feature 4 ran through all stages.</p></div>
          <div className="hcard"><b>Day 11</b><p className="cap">Packaged the review workflow as an installable plugin; this UI polish.</p></div>
        </div>
      </section>

      <section id="modernization">
        <p className="hkick">8 · Modernization engineering</p>
        <h2>Understand the current system, then design its target</h2>
        <p className="lead">Modernization is split into reverse engineering (E1), which builds evidence about the system we have, and target engineering (E2), which turns that evidence into an approved design and an actionable delivery plan.</p>
        <div className="grid2">
          <div className="hcard">
            <p className="phase-label">E1 · Reverse engineering</p>
            <h3>Discover and describe the existing system</h3>
            <div className="hstep"><span className="n">1</span><p><b>Scan:</b> inventory source files and technologies, map dependencies, and capture security, non-functional, and compliance baselines.</p></div>
            <div className="hstep"><span className="n">2</span><p><b>Analyse:</b> identify domain concepts, bounded contexts, business rules, code relationships, dead-code candidates, and test coverage.</p></div>
            <div className="hstep"><span className="n">3</span><p><b>Specify:</b> make functional requirements and acceptance criteria explicit, and record the modernization scope.</p></div>
            <div className="hstep"><span className="n">4</span><p><b>Document:</b> describe the as-is architecture and establish the test/regression baseline, including known gaps.</p></div>
            <p className="cap">Evidence lives under <code>modernization/scan/</code>, <code>analyse/</code>, <code>specify/</code>, and <code>document/</code>.</p>
          </div>
          <div className="hcard">
            <p className="phase-label">E2 · Target engineering</p>
            <h3>Design and prepare the future system</h3>
            <div className="hstep"><span className="n">1</span><p><b>Target architecture:</b> describe the proposed system and record decisions in the target architecture, C4 views, and ADR log.</p></div>
            <div className="hstep"><span className="n">2</span><p><b>Modernization plan:</b> route modules by complexity, sequence the work, and track tasks, risks, and estimates.</p></div>
            <div className="hstep"><span className="n">3</span><p><b>Stories and designs:</b> map user stories and acceptance criteria to low-level designs and behavioral scenarios.</p></div>
            <div className="hstep"><span className="n">4</span><p><b>Test and trace:</b> define the target test strategy and check coverage and links from requirements through implementation tasks to tests.</p></div>
            <p className="cap">These E2 artifacts are design and planning; they do not by themselves mean the modernization has been implemented.</p>
          </div>
        </div>
        <div className="hcard">
          <p className="phase-label">Human checkpoints and safe recovery</p>
          <div className="grid3">
            <div className="intervention-card"><b>Approval gates</b><p>People review the feature spec before design, approve the design before development, and authorize the final PR merge after review comments and required checks are resolved.</p></div>
            <div className="intervention-card"><b>Pause instead of guessing</b><p>Stop and ask for human input when requirements conflict, evidence is missing, the output does not match its input, or safe recovery is unclear. Keep the flow open while blocked.</p></div>
            <div className="intervention-card"><b>Failure and retry behavior</b><p>Failed tests or review findings return to implementation for a fix. The feature pipeline does not currently define a global two- or three-attempt cap. The separate MCP dispatcher stops the same exact tool call after 3 failed attempts and asks the dispatcher what to do next.</p></div>
          </div>
        </div>
      </section>

      <section id="demo">
        <p className="hkick">9 · Show time</p>
        <h2>A two-minute live demo that works</h2>
        <div className="hcard">
          <div className="hstep"><span className="n">1</span><p>Open <code>http://localhost:4200</code>. Point at the three technicians and the stock bars. <i>Say:</i> "Everything you see is calculated by the server."</p></div>
          <div className="hstep"><span className="n">2</span><p>Click <b>Priya Nair</b>. Her single job appears and the selected chip turns dark.</p></div>
          <div className="hstep"><span className="n">3</span><p>Back on <b>Jordan Reyes</b>, try <b>11:30 to 12:30</b>. It is refused: the 45-minute rule. Then book <b>12:00 to 13:00</b>: accepted.</p></div>
          <div className="hstep"><span className="n">4</span><p>Reserve 1 x Capacitor for job 1. Available goes 10 to 9. Press <b>Confirm</b>: pill turns green, number stays 9.</p></div>
          <div className="hstep"><span className="n">5</span><p>Press <b>Release</b> and accept the prompt. Back to 10.</p></div>
          <div className="hstep"><span className="n">6</span><p>Reserve the Thermostat. Refused: out of stock, with the reason.</p></div>
          <p className="note" style={{ margin: '6px 0 0' }}><b>Before you start:</b> the live backend keeps what you do. If you want the numbers above, restart the backend first (<code>mvn spring-boot:run</code> in <code>backend/</code>) so data returns to the seed.</p>
        </div>
        <div className="hcard">
          <p style={{ margin: '0 0 12px' }}><b>Proof this still works after the redesign</b> (headless Edge, real clicks, a clean throwaway backend):</p>
          <div className="proof"><div><b>31/31</b><span>browser checks passed</span></div><div><b>0</b><span>unexpected console errors</span></div><div><b>400px</b><span>no sideways scrolling</span></div><div><b>0</b><span>logic files changed</span></div></div>
        </div>
      </section>


      </main>
    </div>
  );
}
